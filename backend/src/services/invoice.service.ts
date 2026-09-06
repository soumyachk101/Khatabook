import { supabase } from "../utils/supabase";
import { Storage, BUCKETS } from "../utils/storage";
import { uuid } from "uuid";
import { AppError, Errors } from "../utils/response";
import { Invoice, InvoiceStatus, AuthenticatedUser, CreateInvoiceRequest } from "../types";
import { createInvoiceSchema } from "../utils/validators";

export class InvoiceService {
 private userId: string;

 constructor(userId: string) {
 this.userId = userId;
 }

 /**
 * Generate the next invoice number for a business
 */
 async getNextInvoiceNumber(businessId: string, prefix = "INV"): Promise<string> {
 // Try to get the counter atomically
 const { data: business, error: fetchError } = await supabase
 .from("businesses")
 .select("invoice_number_counter, default_invoice_prefix")
 .eq("id", businessId)
 .eq("owner_id", this.userId)
 .single();

 if (fetchError || !business) {
 throw Errors.notFound("Business not found");
 }

 // Use a more robust approach — count existing invoices for this business
 const { count } = await supabase
 .from("invoices")
 .select("*", { count: "exact", head: true })
 .eq("business_id", businessId)
 .eq("user_id", this.userId);

 const nextNumber = (count || 0) + 1;
 const invoicePrefix = business.default_invoice_prefix || prefix;
 return `${invoicePrefix}-${String(nextNumber).padStart(3, "0")}`;
 }

 /**
 * Create a new invoice
 */
 async createInvoice(input: CreateInvoiceRequest): Promise<InvoiceType> {
 // Validate input
 const validated = createInvoiceSchema.parse(input);

 // Auto-generate invoice number if not provided
 let invoiceNumber = validated.invoice_number;
 if (!invoiceNumber) {
 invoiceNumber = await this.getNextInvoiceNumber(validated.business_id);
 }

 // If source_type is receipt_scan, verify the receipt exists
 if (validated.source_type === "receipt_scan") {
 // No receipt_id in this schema version, so skip
 }

 const { data, error } = await supabase
 .from("invoices")
 .insert({
 user_id: this.userId,
 business_id: validated.business_id,
 invoice_number: invoiceNumber,
 invoice_date: validated.invoice_date || new Date().toISOString().split("T")[0],
 due_date: validated.due_date,
 client_name: validated.client_name,
 client_email: validated.client_email,
 client_phone: validated.client_phone,
 client_billing_address: validated.client_billing_address || {},
 client_shipping_address: validated.client_shipping_address || {},
 client_gstin: validated.client_gstin,
 place_of_supply: validated.place_of_supply,
 line_items: validated.line_items,
 sub_total: validated.subtotal,
 cgst_amount: validated.cgst_amount || 0,
 sgst_amount: validated.sgst_amount || 0,
 igst_amount: validated.igst_amount || 0,
 cess_amount: validated.cess_amount || 0,
 discount_amount: validated.discount_amount || 0,
 round_off: validated.round_off || 0,
 grand_total: validated.grand_total,
 reverse_charge: validated.reverse_charge || false,
 notes: validated.notes,
 terms_and_conditions: validated.terms_and_conditions,
 status: validated.source_type === "manual" ? "draft" : "draft",
 source_type: validated.source_type || "manual",
 created_at: new Date().toISOString(),
 })
 .select()
 .single();

 if (error) {
 if (error.code === "23505") {
 throw Errors.conflict("Invoice with this number already exists for this business");
 }
 throw new Error(`Failed to create invoice: ${error.message}`);
 }

 return data;
 }

 /**
 * List invoices with filters
 */
 async listInvoices(filters: {
 business_id?: string;
 status?: string;
 client_gstin?: string;
 from?: string;
 to?: string;
 min_amount?: number;
 max_amount?: number;
 search?: string;
 page: number;
 limit: number;
 sort?: string;
 order?: "asc" | "desc";
 }): Promise<{ items: InvoiceType[]; pagination: { page: number; limit: number; total: number; pages: number } }> {
 let query = supabase
 .from("invoices")
 .select("*", { count: "exact" })
 .eq("user_id", this.userId);

 if (filters.business_id) query = query.eq("business_id", filters.business_id);
 if (filters.status) query = query.eq("status", filters.status);
 if (filters.client_gstin) query = query.eq("client_gstin", filters.client_gstin);
 if (filters.from) query = query.gte("invoice_date", filters.from);
 if (filters.to) query = query.lte("invoice_date", filters.to);
 if (filters.min_amount) query = query.gte("grand_total", filters.min_amount);
 if (filters.max_amount) query = query.lte("grand_total", filters.max_amount);
 if (filters.search) {
 // Search in invoice_number or client_name
 query = query.or(
 `invoice_number.ilike.%${filters.search}%,client_name.ilike.%${filters.search}%`
 );
 }

 const sortField = filters.sort || "invoice_date";
 query = query.order(sortField, { ascending: filters.order === "asc" });

 const from = (filters.page - 1) * filters.limit;
 const to = from + filters.limit - 1;

 const { data, error, count } = await query.range(from, to);

 if (error) {
 throw new Error(`Failed to list invoices: ${error.message}`);
 }

 return {
 items: data || [],
 pagination: {
 page: filters.page,
 limit: filters.limit,
 total: count || 0,
 pages: Math.ceil((count || 0) / filters.limit),
 },
 };
 }

 /**
 * Get invoice by ID
 */
 async getInvoice(invoiceId: string): Promise<InvoiceType> {
 const { data, error } = await supabase
 .from("invoices")
 .select("*")
 .eq("id", invoiceId)
 .eq("user_id", this.userId)
 .single();

 if (error || !data) {
 throw Errors.notFound("Invoice not found");
 }

 return data;
 }

 /**
 * Update invoice
 */
 async updateInvoice(
 invoiceId: string,
 updates: Partial<InvoiceType>
 ): Promise<InvoiceType> {
 // Prevent changing invoice_number or business_id
 delete (updates as Record<string, unknown>).invoice_number;
 delete (updates as Record<string, unknown>).business_id;

 const { data, error } = await supabase
 .from("invoices")
 .update(updates)
 .eq("id", invoiceId)
 .eq("user_id", this.userId)
 .select()
 .single();

 if (error) {
 if (error.code === "23505") {
 throw Errors.conflict("Invoice number already exists");
 }
 throw new Error(`Failed to update invoice: ${error.message}`);
 }

 if (!data) {
 throw Errors.notFound("Invoice not found");
 }

 return data;
 }

 /**
 * Delete invoice (only drafts allowed)
 */
 async deleteInvoice(invoiceId: string): Promise<void> {
 const { data: invoice } = await supabase
 .from("invoices")
 .select("status")
 .eq("id", invoiceId)
 .eq("user_id", this.userId)
 .single();

 if (!invoice) {
 throw Errors.notFound("Invoice not found");
 }

 if (invoice.status !== "draft") {
 throw Errors.conflict("Cannot delete invoice that is not in draft status");
 }

 const { error } = await supabase
 .from("invoices")
 .delete()
 .eq("id", invoiceId)
 .eq("user_id", this.userId);

 if (error) {
 throw new Error(`Failed to delete invoice: ${error.message}`);
 }
 }

 /**
 * Mark invoice as sent
 */
 async sendInvoice(
 invoiceId: string,
 _channel: string,
 _recipient: string
 ): Promise<InvoiceType> {
 const { data, error } = await supabase
 .from("invoices")
 .update({
 status: "sent",
 sent_at: new Date().toISOString(),
 })
 .eq("id", invoiceId)
 .eq("user_id", this.userId)
 .select()
 .single();

 if (error || !data) {
 throw new Error("Failed to send invoice");
 }

 // TODO: Trigger email/WhatsApp notification via notification service

 return data;
 }

 /**
 * Get invoice counters for a business
 */
 async getInvoiceCounters(businessId: string): Promise<{ series: string; last_number: number; next_number: number }> {
 const { count } = await supabase
 .from("invoices")
 .select("*", { count: "exact", head: true })
 .eq("business_id", businessId)
 .eq("user_id", this.userId);

 const lastNumber = count || 0;
 return {
 series: "INV",
 last_number: lastNumber,
 next_number: lastNumber + 1,
 };
 }
}
