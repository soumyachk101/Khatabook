/**
 * Core type definitions for Khatabook AI API layer.
 */

// ============================================================================
// User / Auth
// ============================================================================

export interface Profile {
 id: string;
 full_name: string;
 phone: string | null;
 avatar_url: string | null;
 preferred_language: string;
 currency: string;
 timezone: string;
 gstin: string | null;
 gst_registration_type: string | null;
 gst_annual_turnover: number | null;
 email_verified: boolean;
 onboarding_completed: boolean;
 free_trial_ends_at: string | null;
 subscription_plan: string;
 ai_credits_used: number;
 ai_credits_limit: number;
 created_at: string;
 updated_at: string;
}

// ============================================================================
// Business
// ============================================================================

export interface Business {
 id: string;
 owner_id: string;
 name: string;
 logo_url: string | null;
 tagline: string | null;
 address_line1: string | null;
 address_line2: string | null;
 city: string | null;
 state: string;
 pincode: string | null;
 country: string;
 gstin: string | null;
 pan_number: string | null;
 udyam_registration: string | null;
 financial_year_start_month: number;
 gst_applicable: boolean;
 tcs_applicable: boolean;
 tds_applicable: boolean;
 default_payment_terms: number;
 default_invoice_prefix: string;
 invoice_number_counter: number;
 default_currency: string;
 bank_details: Record<string, unknown>;
 is_active: boolean;
 created_at: string;
 updated_at: string;
}

// ============================================================================
// Receipt
// ============================================================================

export type ReceiptProcessingStatus = "pending" | "processing" | "completed" | "failed" | "review_required";

export type ReceiptReviewStatus = "auto" | "pending_review" | "approved" | "edited" | "rejected";

export interface Receipt {
 id: string;
 user_id: string;
 business_id: string | null;
 original_image_url: string;
 original_filename: string | null;
 file_size_bytes: number | null;
 mime_type: string;
 thumbnail_url: string | null;
 preprocessed_image_url: string | null;
 ai_confidence: number | null;
 ai_model_version: string | null;
 ai_raw_response: Record<string, unknown> | null;
 processing_status: ReceiptProcessingStatus;
 processing_error: string | null;
 processed_at: string | null;
 vendor_name: string | null;
 vendor_gstin: string | null;
 vendor_address: string | null;
 invoice_number: string | null;
 invoice_date: string | null;
 due_date: string | null;
 sub_total: number | null;
 cgst_amount: number | null;
 sgst_amount: number | null;
 igst_amount: number | null;
 cess_amount: number;
 discount_amount: number;
 total_amount: number | null;
 currency: string;
 line_items: Array<Record<string, unknown>>;
 category_id: string | null;
 suggested_category_id: string | null;
 linked_invoice_id: string | null;
 linked_expense_id: string | null;
 review_status: ReceiptReviewStatus;
 reviewed_by: string | null;
 reviewed_at: string | null;
 tags: string[];
 user_notes: string | null;
 created_at: string;
 updated_at: string;
}

// ============================================================================
// Invoice
// ============================================================================

export type InvoiceStatus = "draft" | "sent" | "viewed" | "partial" | "paid" | "overdue" | "cancelled" | "void";

export type InvoiceSourceType = "manual" | "receipt_scan" | "import" | "api";

export interface InvoiceLineItem {
 description: string;
 hsn_code: string;
 quantity: number;
 unit: string;
 unit_price: number;
 discount_pct: number;
 gst_rate: number;
 amount: number;
 cgst: number;
 sgst: number;
 igst: number;
 total: number;
}

export interface Invoice {
 id: string;
 user_id: string;
 business_id: string;
 invoice_number: string;
 invoice_date: string;
 due_date: string;
 client_name: string;
 client_email: string | null;
 client_phone: string | null;
 client_gstin: string | null;
 client_billing_address: Record<string, unknown>;
 client_shipping_address: Record<string, unknown>;
 place_of_supply: string;
 line_items: InvoiceLineItem[];
 sub_total: number;
 cgst_amount: number;
 sgst_amount: number;
 igst_amount: number;
 cess_amount: number;
 discount_amount: number;
 round_off: number;
 grand_total: number;
 reverse_charge: boolean;
 notes: string | null;
 terms_and_conditions: string | null;
 pdf_url: string | null;
 status: InvoiceStatus;
 viewed_at: string | null;
 sent_at: string | null;
 source_type: InvoiceSourceType;
 source_receipt_id: string | null;
 created_at: string;
 updated_at: string;
}

// ============================================================================
// Expense
// ============================================================================

export type ExpensePaymentMethod = "cash" | "upi" | "bank_transfer" | "cheque" | "card" | "wallet" | "other";

export type ExpenseSourceType = "manual" | "receipt_scan" | "import" | "api";

export interface Expense {
 id: string;
 user_id: string;
 business_id: string;
 description: string;
 category_id: string;
 vendor_name: string | null;
 vendor_gstin: string | null;
 amount: number;
 currency: string;
 gst_applicable: boolean;
 gst_rate: number;
 cgst_amount: number;
 sgst_amount: number;
 igst_amount: number;
 hsn_code: string | null;
 expense_date: string;
 payment_date: string | null;
 payment_method: ExpensePaymentMethod | null;
 receipt_id: string | null;
 tds_deducted: number;
 source_type: ExpenseSourceType;
 notes: string | null;
 tags: string[];
 attachment_urls: string[];
 deleted_at: string | null;
 created_at: string;
 updated_at: string;
}

// ============================================================================
// Payment
// ============================================================================

export type PaymentStatus = "pending" | "completed" | "failed" | "refunded";

export interface Payment {
 id: string;
 user_id: string;
 business_id: string;
 invoice_id: string;
 amount: number;
 currency: string;
 payment_method: string;
 reference_number: string | null;
 payment_date: string;
 bank_name: string | null;
 account_last_four: string | null;
 tds_deducted: number;
 notes: string | null;
 attachment_urls: string[];
 status: PaymentStatus;
 recorded_by: string | null;
 created_at: string;
 updated_at: string;
}

// ============================================================================
// Category
// ============================================================================

export type CategoryType = "income" | "expense" | "transfer";

export interface Category {
 id: string;
 owner_id: string | null;
 parent_id: string | null;
 name: string;
 slug: string;
 description: string | null;
 icon: string | null;
 color: string;
 type: CategoryType;
 category_group: string | null;
 hsn_code: string | null;
 gst_rate: number;
 is_system_default: boolean;
 is_active: boolean;
 created_at: string;
}

// ============================================================================
// GST Return
// ============================================================================

export type GSTQuarter = "Q1" | "Q2" | "Q3" | "Q4";

export type GSTFilingStatus = "draft" | "ready_to_file" | "filed" | "amended";

export interface GSTReturn {
 id: string;
 user_id: string;
 business_id: string;
 financial_year: string;
 quarter: GSTQuarter;
 quarter_start_date: string;
 quarter_end_date: string;
 total_taxable_value: number;
 total_cgst: number;
 total_sgst: number;
 total_igst: number;
 total_cess: number;
 input_cgst: number;
 input_sgst: number;
 input_igst: number;
 input_cess: number;
 net_cgst: number;
 net_sgst: number;
 net_igst: number;
 gstr3b_total_liability: number;
 b2b_invoice_count: number;
 hsn_summary: Array<Record<string, unknown>>;
 filing_status: GSTFilingStatus;
 filed_at: string | null;
 acknowledgment_number: string | null;
 created_at: string;
 updated_at: string;
}

// ============================================================================
// Dashboard
// ============================================================================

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

export interface MonthlyDataPoint {
 month: string;
 revenue: number;
 expenses: number;
 profit: number;
 invoices_count: number;
 receipts_count: number;
 gst_payable: number;
}

export interface CategoryBreakdownItem {
 name: string;
 amount: number;
 percentage: number;
 transaction_count: number;
}

export interface TopClient {
 name: string;
 total_revenue: number;
 invoice_count: number;
}

export interface CashFlowPoint {
 date: string;
 inflow: number;
 outflow: number;
 net: number;
}

// ============================================================================
// Pagination
// ============================================================================

export interface PaginationMeta {
 page: number;
 limit: number;
 total: number;
 pages: number;
}

export interface PaginatedResponse<T> {
 items: T[];
 pagination: PaginationMeta;
}

// ============================================================================
// API Response
// ============================================================================

export interface APIResponse<T> {
 success: boolean;
 data: T | null;
 error: APIError | null;
}

export interface APIError {
 code: string;
 message: string;
 details?: Record<string, unknown>;
}

// ============================================================================
// Pagination helper type
// ============================================================================

export interface PaginationParams {
 page?: number;
 limit?: number;
}

export interface ListFilters {
 business_id?: string;
 from?: string;
 to?: string;
 sort?: string;
 order?: "asc" | "desc";
}
