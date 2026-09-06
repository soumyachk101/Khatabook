/**
 * Khatabook AI — Shared AI Types
 *
 * Exported from shared/ so both frontend and backend can reference
 * the exact same contracts without duplication.
 */

export interface ReceiptLineItem {
 description: string;
 quantity: number | null;
 unitPrice: number | null;
 gstRate: number | null;
 amount: number | null;
}

export interface ReceiptExtraction {
 vendorName: string | null;
 vendorAddress: string | null;
 vendorGstin: string | null;
 invoiceNumber: string | null;
 invoiceDate: string | null;
 dueDate: string | null;
 paymentMode: string | null;
 subTotal: number | null;
 cgstAmount: number | null;
 sgstAmount: number | null;
 igstAmount: number | null;
 cessAmount: number | null;
 discountAmount: number | null;
 totalAmount: number | null;
 currency: string;
 lineItems: ReceiptLineItem[];
 confidence: number;
 processingStatus: 'pending' | 'processing' | 'completed' | 'failed' | 'review_required';
 processingError: string | null;
 modelVersion: string | null;
}

export interface CategorizeRequest {
 description: string;
 amount: number;
 vendorName?: string;
 vendorGstin?: string;
 previousCategoryId?: string | null;
 businessId?: string;
}

export interface CategorizeResult {
 categoryId: string;
 categoryName: string;
 categorySlug: string;
 categoryGroup: string;
 confidence: number;
 gstRate: number | null;
 hsnCode: string | null;
 suggestedSubcategory: string | null;
 reasoning: string;
}

export interface GSTDetail {
 vendorGstin: string;
 placeOfSupply: string;
 placeOfSupplyState: string;
 isInterstate: boolean;
 subTotal: number;
 cgstAmount: number;
 sgstAmount: number;
 igstAmount: number;
 totalTax: number;
 gstRate: number;
 hsnCode: string | null;
}

export interface GSTR1Entry {
 invoiceNumber: string;
 invoiceDate: string;
 recipientGstin: string;
 recipientName: string;
 placeOfSupply: string;
 taxableValue: number;
 cgst: number;
 sgst: number;
 igst: number;
 cess: number;
 invoiceType: 'B2B' | 'B2C' | 'B2CL' | 'B2CS';
 hsnCode: string | null;
}

export interface GSTR3BSummary {
 outwardTaxable: number;
 outwardIgst: number;
 outwardCess: number;
 inwardTaxable: number;
 inputCgst: number;
 inputSgst: number;
 inputIgst: number;
 inputCess: number;
 netCgstLiability: number;
 netSgstLiability: number;
 netIgstLiability: number;
 totalLiability: number;
}

export interface SpendingInsight {
 id: string;
 type: 'trend' | 'anomaly' | 'suggestion' | 'alert';
 title: string;
 description: string;
 category: string;
 amount: number;
 period: string;
 priority: 'low' | 'medium' | 'high';
 actionable: boolean;
 actionLabel?: string;
 actionRoute?: string;
}

export interface TaxSavingSuggestion {
 id: string;
 title: string;
 description: string;
 estimatedSaving: number;
 section: string;
 documents?: string[];
 priority: 'low' | 'medium' | 'high';
 deadline?: string;
}

export interface SystemCategory {
 id: string;
 name: string;
 slug: string;
 type: 'income' | 'expense';
 group: string;
 color: string;
 icon: string;
 gstRate: number | null;
 keywords: string[];
}

export interface GSTReturn {
 id: string;
 userId: string;
 businessId: string;
 financialYear: string;
 quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
 quarterStartDate: string;
 quarterEndDate: string;
 totalTaxableValue: number;
 totalCgst: number;
 totalSgst: number;
 totalIgst: number;
 inputCgst: number;
 inputSgst: number;
 inputIgst: number;
 gstr3bTotalLiability: number;
 hsnSummary: Record<string, unknown>[];
 filingStatus: 'draft' | 'ready_to_file' | 'filed' | 'amended';
 filedAt?: string | null;
 createdAt: string;
}
