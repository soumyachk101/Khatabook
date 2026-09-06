import Razorpay from "razorpay";
import crypto from "crypto";
import { supabase } from "../utils/supabase";
import { AppError, Errors } from "../utils/response";
import { Payment, PaymentStatus, PaymentMethod, AuthenticatedUser } from "../types";

const razorpay = new Razorpay({
 key_id: process.env.RAZORPAY_KEY_ID || "",
 key_secret: process.env.RAZORPAY_KEY_SECRET || "",
});

export class PaymentService {
 private userId: string;

 constructor(userId: string) {
 this.userId = userId;
 }

 /**
 * Create a Razorpay order for an invoice payment
 */
 async createOrder(
 invoiceId: string,
 amount: number,
 description?: string
 ): Promise<{ orderId: string; amount: number; currency: string; keyId: string }> {
 // Verify invoice belongs to user
 const { data: invoice, error: invError } = await supabase
 .from("invoices")
 .select("id, grand_total, status")
 .eq("id", invoiceId)
 .eq("user_id", this.userId)
 .single();

 if (invError || !invoice) {
 throw Errors.notFound("Invoice not found");
 }

 if (invoice.status === "paid" || invoice.status === "cancelled" || invoice.status === "void") {
 throw Errors.conflict(`Cannot create payment for invoice in ${invoice.status} status`);
 }

 // Create Razorpay order
 const options = {
 amount: Math.round(amount * 100), // Razorpay uses paise
 currency: "INR",
 receipt: `inv_${invoiceId}`,
 notes: {
 invoice_id: invoiceId,
 description: description || `Payment for invoice`,
 },
 };

 let order: Razorpay.OrderResponse;
 try {
 order = await razorpay.orders.create(options);
 } catch (err) {
 console.error("Razorpay order creation failed:", err);
 throw AppError.serviceUnavailable("Payment gateway temporarily unavailable");
 }

 // Store order reference in DB
 await supabase.from("payments").insert({
 user_id: this.userId,
 business_id: (invoice as Record<string, string>).business_id,
 invoice_id: invoiceId,
 amount,
 currency: "INR",
 payment_method: "upi",
 reference_number: order.id,
 status: "pending",
 });

 return {
 orderId: order.id,
 amount: order.amount / 100, // Return in rupees
 currency: order.currency,
 keyId: process.env.RAZORPAY_KEY_ID || "",
 };
 }

 /**
 * Verify Razorpay payment signature
 */
 verifyPaymentSignature(
 orderId: string,
 paymentId: string,
 signature: string
 ): boolean {
 const secret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET || "";
 const body = `${orderId}|${paymentId}`;
 const expectedSignature = crypto
 .createHmac("sha256", secret)
 .update(body)
 .digest("hex");

 return signature === expectedSignature;
 }

 /**
 * Process a captured payment
 */
 async processCapturedPayment(
 razorpayPayment: {
 id: string;
 amount: number;
 method: string;
 email?: string;
 contact?: string;
 }
 ): Promise<Payment> {
 // Find pending payment for this order
 const { data: payment, error: findError } = await supabase
 .from("payments")
 .select("*")
 .eq("reference_number", razorpayPayment.order_id || razorpayPayment.id)
 .eq("user_id", this.userId)
 .eq("status", "pending")
 .single();

 if (findError || !payment) {
 // Try to find by invoice
 const { data: invoices } = await supabase
 .from("invoices")
 .select("id, business_id")
 .eq("user_id", this.userId)
 .limit(1);

 const businessId = invoices?.[0]?.business_id;

 // Create new payment record
 const { data: newPayment, error: createError } = await supabase
 .from("payments")
 .insert({
 user_id: this.userId,
 business_id: businessId,
 invoice_id: (payment as Record<string, string>)?.invoice_id || "",
 amount: razorpayPayment.amount / 100,
 currency: "INR",
 payment_method: (razorpayPayment.method as PaymentMethod) || "upi",
 reference_number: razorpayPayment.id,
 payment_date: new Date().toISOString().split("T")[0],
 status: "completed",
 })
 .select()
 .single();

 if (createError) {
 throw new Error(`Failed to record payment: ${createError.message}`);
 }
 return newPayment;
 }

 // Update existing payment to completed
 const { data, error } = await supabase
 .from("payments")
 .update({
 status: "completed",
 payment_date: new Date().toISOString().split("T")[0],
 })
 .eq("id", (payment as Record<string, string>).id)
 .select()
 .single();

 if (error) {
 throw new Error(`Failed to update payment: ${error.message}`);
 }

 return data;
 }

 /**
 * Mark payment as failed
 */
 async markFailed(razorpayPaymentId: string): Promise<void> {
 const { error } = await supabase
 .from("payments")
 .update({ status: "failed" })
 .eq("reference_number", razorpayPaymentId)
 .eq("user_id", this.userId);

 if (error) {
 console.error("Failed to mark payment as failed:", error);
 }
 }

 /**
 * Mark payment as refunded
 */
 async markRefunded(razorpayRefundId: string): Promise<void> {
 const { error } = await supabase
 .from("payments")
 .update({ status: "refunded" })
 .eq("reference_number", razorpayRefundId)
 .eq("user_id", this.userId);

 if (error) {
 console.error("Failed to mark payment as refunded:", error);
 }
 }

 /**
 * Get payment by ID
 */
 async getPayment(paymentId: string): Promise<Payment> {
 const { data, error } = await supabase
 .from("payments")
 .select("*")
 .eq("id", paymentId)
 .eq("user_id", this.userId)
 .single();

 if (error || !data) {
 throw Errors.notFound("Payment not found");
 }

 return data;
 }

 /**
 * List payments
 */
 async listPayments(filters: {
 invoice_id?: string;
 status?: string;
 payment_method?: string;
 from?: string;
 to?: string;
 page: number;
 limit: number;
 }): Promise<{ items: Payment[]; pagination: { page: number; limit: number; total: number; pages: number } }> {
 let query = supabase
 .from("payments")
 .select("*", { count: "exact" })
 .eq("user_id", this.userId);

 if (filters.invoice_id) query = query.eq("invoice_id", filters.invoice_id);
 if (filters.status) query = query.eq("status", filters.status);
 if (filters.payment_method) query = query.eq("payment_method", filters.payment_method);
 if (filters.from) query = query.gte("payment_date", filters.from);
 if (filters.to) query = query.lte("payment_date", filters.to);

 query = query.order("payment_date", { ascending: false });

 const from = (filters.page - 1) * filters.limit;
 const to = from + filters.limit - 1;

 const { data, error, count } = await query.range(from, to);

 if (error) {
 throw new Error(`Failed to list payments: ${error.message}`);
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
}
