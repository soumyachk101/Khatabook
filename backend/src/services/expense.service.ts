import { supabase } from "../utils/supabase";
import { Errors } from "../utils/response";
import { CreateExpenseInput } from "../utils/validators";
import { Expense } from "../types";

export class ExpenseService {
 private userId: string;

 constructor(userId: string) {
 this.userId = userId;
 }

 /**
 * Create expense
 */
 async createExpense(input: CreateExpenseInput): Promise<Expense> {
 const { data, error } = await supabase
 .from("expenses")
 .insert({
 user_id: this.userId,
 business_id: input.business_id,
 description: input.description,
 category_id: input.category_id,
 amount: input.amount,
 expense_date: input.expense_date || new Date().toISOString().split("T")[0],
 payment_date: input.payment_date,
 payment_method: input.payment_method,
 gst_applicable: input.gst_applicable ?? true,
 gst_rate: input.gst_rate || 0,
 cgst_amount: input.cgst_amount || 0,
 sgst_amount: input.sgst_amount || 0,
 igst_amount: input.igst_amount || 0,
 hsn_code: input.hsn_code,
 vendor_name: input.vendor_name,
 vendor_gstin: input.vendor_gstin,
 tds_deducted: input.tds_deducted || 0,
 notes: input.notes,
 tags: input.tags || [],
 attachment_urls: input.attachment_urls || [],
 source_type: input.source_type || "manual",
 receipt_id: input.receipt_id,
 created_at: new Date().toISOString(),
 })
 .select()
 .single();

 if (error) {
 throw new Error(`Failed to create expense: ${error.message}`);
 }

 return data;
 }

 /**
 * List expenses with filters
 */
 async listExpenses(filters: {
 business_id?: string;
 category_id?: string;
 payment_method?: string;
 vendor?: string;
 search?: string;
 from?: string;
 to?: string;
 page: number;
 limit: number;
 sort?: string;
 order?: "asc" | "desc";
 }): Promise<{ items: Expense[]; pagination: { page: number; limit: number; total: number; pages: number } }> {
 let query = supabase
 .from("expenses")
 .select("*", { count: "exact" })
 .eq("user_id", this.userId)
 .is("deleted_at", null);

 if (filters.business_id) query = query.eq("business_id", filters.business_id);
 if (filters.category_id) query = query.eq("category_id", filters.category_id);
 if (filters.payment_method) query = query.eq("payment_method", filters.payment_method);
 if (filters.vendor) query = query.ilike("vendor_name", `%${filters.vendor}%`);
 if (filters.from) query = query.gte("expense_date", filters.from);
 if (filters.to) query = query.lte("expense_date", filters.to);
 if (filters.search) {
 query = query.or(
 `description.ilike.%${filters.search}%,vendor_name.ilike.%${filters.search}%`
 );
 }

 const sortField = filters.sort || "expense_date";
 query = query.order(sortField, { ascending: filters.order === "asc" });

 const from = (filters.page - 1) * filters.limit;
 const to = from + filters.limit - 1;

 const { data, error, count } = await query.range(from, to);

 if (error) {
 throw new Error(`Failed to list expenses: ${error.message}`);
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
 * Get expense by ID
 */
 async getExpense(expenseId: string): Promise<Expense> {
 const { data, error } = await supabase
 .from("expenses")
 .select("*")
 .eq("id", expenseId)
 .eq("user_id", this.userId)
 .is("deleted_at", null)
 .single();

 if (error || !data) {
 throw Errors.notFound("Expense not found");
 }

 return data;
 }

 /**
 * Update expense
 */
 async updateExpense(expenseId: string, updates: Partial<Expense>): Promise<Expense> {
 const { data, error } = await supabase
 .from("expenses")
 .update({ ...updates, updated_at: new Date().toISOString() })
 .eq("id", expenseId)
 .eq("user_id", this.userId)
 .is("deleted_at", null)
 .select()
 .single();

 if (error) {
 throw new Error(`Failed to update expense: ${error.message}`);
 }

 if (!data) {
 throw Errors.notFound("Expense not found");
 }

 return data;
 }

 /**
 * Soft delete expense
 */
 async deleteExpense(expenseId: string): Promise<void> {
 const { error } = await supabase
 .from("expenses")
 .update({ deleted_at: new Date().toISOString() })
 .eq("id", expenseId)
 .eq("user_id", this.userId)
 .is("deleted_at", null);

 if (error) {
 throw new Error(`Failed to delete expense: ${error.message}`);
 }
 }

 /**
 * Get expense summary for a period
 */
 async getExpenseSummary(filters: {
 business_id?: string;
 from?: string;
 to?: string;
 }): Promise<{ total: number; count: number; by_category: Record<string, { amount: number; count: number }> }> {
 let query = supabase
 .from("expenses")
 .select("amount, category_id", { count: "exact" })
 .eq("user_id", this.userId)
 .is("deleted_at", null);

 if (filters.business_id) query = query.eq("business_id", filters.business_id);
 if (filters.from) query = query.gte("expense_date", filters.from);
 if (filters.to) query = query.lte("expense_date", filters.to);

 const { data, error, count } = await query;

 if (error) {
 throw new Error(`Failed to get expense summary: ${error.message}`);
 }

 const total = (data || []).reduce((sum, e) => sum + (e.amount || 0), 0);

 return {
 total,
 count: count || 0,
 by_category: {},
 };
 }
}
