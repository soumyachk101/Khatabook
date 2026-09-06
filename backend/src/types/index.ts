import { Database } from "./supabase-generated";

// ============================================================
// Core Type Definitions for Khatabook AI
// ============================================================

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Business = Database["public"]["Tables"]["businesses"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type Receipt = Database["public"]["Tables"]["receipts"]["Row"];
export type Invoice = Database["public"]["Tables"]["invoices"]["Row"];
export type Expense = Database["public"]["Tables"]["expenses"]["Row"];
export type Payment = Database["public"]["Tables"]["payments"]["Row"];
export type GSTReturn = Database["public"]["Tables"]["gst_returns"]["Row"];
export type Reminder = Database["public"]["Tables"]["reminders"]["Row"];
export type AuditLog = Database["public"]["Tables"]["audit_logs"]["Row"];
export type AIJob = Database["public"]["Tables"]["ai_jobs"]["Row"];
export type BusinessMember = Database["public"]["Tables"]["business_members"]["Row"];

// ============================================================
// Extended / Composite Types
// ============================================================

export interface LineItem {
 description: string;
 hsn_sac?: string;
 quantity: number;
 unit?: string;
 unit_price: number;
 discount_pct?: number;
 gst_rate: number;
 amount: number;
 cgst?: number;
 sgst?: number;
 igst?: number;
 total: number;
}

export interface AIExtractedData {
 vendor?: string;
 vendor_address?: string;
 gstin?: string;
 date?: string;
 time?: string;
 invoice_number?: string;
 payment_method?: string;
 items?: Array<{
 name: string;
 hsn_sac?: string;
 quantity: number;
 unit?: string;
 rate: number;
 discount?: number;
 amount: number;
 }>;
 subtotal?: number;
 total_tax?: number;
 total?: number;
 round_off?: number;
 amount_paid?: number;
 change?: number;
 cgst?: Array<{ rate: number; amount: number }>;
 sgst?: Array<{ rate: number; amount: number }>;
 igst?: Array<{ rate: number; amount: number }>;
 confidence_note?: string;
 error?: string;
 raw_text?: string;
}

export interface GSTDetails {
 cgst: Array<{ rate: number; amount: number }>;
 sgst: Array<{ rate: number; amount: number }>;
 igst: Array<{ rate: number; amount: number }>;
 total_tax: number;
}

export interface PaginatedResult<T> {
 items: T[];
 pagination: {
 page: number;
 limit: number;
 total: number;
 pages: number;
 };
}

export interface DashboardSummary {
 period: { from: string; to: string };
 revenue: {
 total: number;
 invoiced: number;
 received: number;
 pending: number;
 overdue: number;
 };
 expenses: {
 total: number;
 by_category: Record<string, number>;
 };
 gst: {
 output_tax: number;
 input_tax: number;
 net_payable: number;
 itc_available: number;
 };
 receipts: {
 scanned_this_month: number;
 pending_review: number;
 };
 invoices: {
 total: number;
 paid: number;
 pending: number;
 overdue: number;
 draft: number;
 };
 cash_flow: {
 opening: number;
 inflows: number;
 outflows: number;
 closing: number;
 };
}

export interface MonthlyStats {
 months: Array<{
 month: string;
 revenue: number;
 expenses: number;
 profit: number;
 invoices_count: number;
 receipts_count: number;
 gst_payable: number;
 }>;
 totals: {
 revenue: number;
 expenses: number;
 profit: number;
 };
}

export interface CategoryBreakdown {
 categories: Array<{
 name: string;
 amount: number;
 percentage: number;
 transaction_count: number;
 }>;
 total: number;
}

// ============================================================
// Request/Response DTOs
// ============================================================

export interface CreateInvoiceRequest {
 business_id: string;
 invoice_type?: string;
 invoice_number?: string;
 client_name: string;
 client_email?: string;
 client_phone?: string;
 client_billing_address?: Record<string, string>;
 client_shipping_address?: Record<string, string>;
 client_gstin?: string;
 place_of_supply: string;
 line_items: LineItem[];
 subtotal: number;
 cgst_amount?: number;
 sgst_amount?: number;
 igst_amount?: number;
 cess_amount?: number;
 discount_amount?: number;
 round_off?: number;
 grand_total: number;
 reverse_charge?: boolean;
 notes?: string;
 terms_and_conditions?: string;
 due_date: string;
 invoice_date?: string;
 source_type?: string;
}

export interface CreateExpenseRequest {
 business_id: string;
 description: string;
 category_id: string;
 amount: number;
 expense_date?: string;
 payment_date?: string;
 payment_method?: string;
 gst_applicable?: boolean;
 gst_rate?: number;
 cgst_amount?: number;
 sgst_amount?: number;
 igst_amount?: number;
 hsn_code?: string;
 vendor_name?: string;
 vendor_gstin?: string;
 tds_deducted?: number;
 notes?: string;
 tags?: string[];
 attachment_urls?: string[];
 source_type?: string;
 receipt_id?: string;
}

export interface CreateReminderRequest {
 invoice_id: string;
 recipient_email: string;
 recipient_name?: string;
 reminder_type: string;
 scheduled_at: string;
 template_id?: string;
}

export interface CreatePaymentLinkRequest {
 invoice_id: string;
 amount: number;
 method?: string;
 description?: string;
}

export interface VerifyPaymentRequest {
 invoice_id: string;
 razorpay_payment_id: string;
 razorpay_order_id: string;
 razorpay_signature: string;
}

// ============================================================
// Subscription & Plan Types
// ============================================================

export type SubscriptionPlan = "free" | "starter" | "pro" | "enterprise";
export type GSTRegistrationType =
 | "regular"
 | "composition"
 | "casual"
 | "non_resident"
 | "unregistered";
export type PaymentMethod =
 | "cash"
 | "upi"
 | "bank_transfer"
 | "cheque"
 | "card"
 | "wallet"
 | "other";
export type ProcessingStatus =
 | "pending"
 | "processing"
 | "completed"
 | "failed"
 | "review_required";
export type ReviewStatus = "auto" | "pending_review" | "approved" | "edited" | "rejected";
export type InvoiceStatus =
 | "draft"
 | "sent"
 | "viewed"
 | "partial"
 | "paid"
 | "overdue"
 | "cancelled"
 | "void";
export type PaymentStatus = "pending" | "completed" | "failed" | "refunded";
export type ReminderType =
 | "before_due"
 | "on_due"
 | "after_due_1"
 | "after_due_7"
 | "after_due_15"
 | "custom";
export type ReminderStatus = "scheduled" | "sent" | "failed" | "cancelled";
export type FilingStatus = "draft" | "ready_to_file" | "filed" | "amended";
export type Quarter = "Q1" | "Q2" | "Q3" | "Q4";
export type SourceType = "manual" | "receipt_scan" | "import" | "api";

// ============================================================
// User Context (from JWT/session)
// ============================================================

export interface AuthenticatedUser {
 id: string;
 email?: string;
 phone?: string;
 full_name?: string;
 plan: SubscriptionPlan;
 business_id?: string;
}

// ============================================================
// Razorpay Types
// ============================================================

export interface RazorpayOrderResponse {
 id: string;
 entity: string;
 amount: number;
 amount_paid: number;
 amount_due: number;
 currency: string;
 receipt: string;
 status: string;
 created_at: number;
}

export interface RazorpayPaymentResponse {
 id: string;
 entity: string;
 amount: number;
 currency: string;
 status: string;
 method: string;
 email?: string;
 contact?: string;
 created_at: number;
}
