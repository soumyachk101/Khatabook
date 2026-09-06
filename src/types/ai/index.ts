/**
 * Core type definitions for Khatabook AI.
 */

export interface ReceiptExtraction {
 vendorName: string | null;
 vendorAddress: string | null;
 vendorGstin: string | null;
 invoiceNumber: string | null;
 invoiceDate: string | null; // ISO date string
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
 confidence: number; // 0.00 – 1.00
 processingStatus: 'pending' | 'processing' | 'completed' | 'failed' | 'review_required';
 processingError: string | null;
 modelVersion: string | null;
}

export interface ReceiptLineItem {
 description: string;
 quantity: number | null;
 unitPrice: number | null;
 gstRate: number | null;
 amount: number | null;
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

export interface GSTValidationResult {
 isValid: boolean;
 errors: string[];
 warnings: string[];
}

export interface SpendingInsights {
 totalSpent: number;
 totalIncome: number;
 netSavings: number;
 period: {
 from: string;
 to: string;
 };
 topCategories: CategorySpending[];
 topVendors: VendorSpending[];
 dailyAverage: number;
 monthlyTrend: MonthlyTrend[];
 comparison: ComparisonData | null;
}

export interface CategorySpending {
 categoryId: string;
 categoryName: string;
 categorySlug: string;
 amount: number;
 percentage: number;
 transactionCount: number;
 gstAmount: number;
}

export interface VendorSpending {
 vendorName: string;
 amount: number;
 transactionCount: number;
 categoryName: string;
 lastTransactionDate: string;
}

export interface MonthlyTrend {
 month: string;
 income: number;
 expense: number;
 savings: number;
}

export interface ComparisonData {
 previousPeriodTotal: number;
 changeAmount: number;
 changePercentage: number;
 trend: 'up' | 'down' | 'stable';
}

export interface TaxSavingSuggestion {
 id: string;
 title: string;
 description: string;
 category: 'itc' | 'deduction' | 'section_44ad' | 'presumptive' | 'tds' | 'general';
 estimatedSaving: number;
 priority: 'high' | 'medium' | 'low';
 actionRequired: string;
}

export interface ExpensePrediction {
 month: string;
 predictedAmount: number;
 confidence: number;
 breakdown: CategoryPrediction[];
}

export interface CategoryPrediction {
 categorySlug: string;
 categoryName: string;
 predictedAmount: number;
 averageSpend: number;
}

export interface AIJobResult<T> {
 success: boolean;
 data?: T;
 error?: {
 code: string;
 message: string;
 details?: Record<string, unknown>;
 };
 meta: {
 model: string;
 promptTokens: number;
 completionTokens: number;
 totalCostUsd: number;
 latencyMs: number;
 fallbackUsed: boolean;
 };
}

export interface IndianState {
 code: string;
 name: string;
}

export interface SystemCategory {
 id: string;
 slug: string;
 name: string;
 type: 'income' | 'expense';
 group: string;
 gstRate: number | null;
}

export const INDIAN_STATES: IndianState[] = [
 { code: 'AP', name: 'Andhra Pradesh' },
 { code: 'AR', name: 'Arunachal Pradesh' },
 { code: 'AS', name: 'Assam' },
 { code: 'BR', name: 'Bihar' },
 { code: 'CG', name: 'Chhattisgarh' },
 { code: 'GA', name: 'Goa' },
 { code: 'GJ', name: 'Gujarat' },
 { code: 'HR', name: 'Haryana' },
 { code: 'HP', name: 'Himachal Pradesh' },
 { code: 'JH', name: 'Jharkhand' },
 { code: 'KA', name: 'Karnataka' },
 { code: 'KL', name: 'Kerala' },
 { code: 'MP', name: 'Madhya Pradesh' },
 { code: 'MH', name: 'Maharashtra' },
 { code: 'MN', name: 'Manipur' },
 { code: 'ML', name: 'Meghalaya' },
 { code: 'MZ', name: 'Mizoram' },
 { code: 'NL', name: 'Nagaland' },
 { code: 'OR', name: 'Odisha' },
 { code: 'PB', name: 'Punjab' },
 { code: 'RJ', name: 'Rajasthan' },
 { code: 'SK', name: 'Sikkim' },
 { code: 'TN', name: 'Tamil Nadu' },
 { code: 'TG', name: 'Telangana' },
 { code: 'TR', name: 'Tripura' },
 { code: 'UK', name: 'Uttarakhand' },
 { code: 'UP', name: 'Uttar Pradesh' },
 { code: 'WB', name: 'West Bengal' },
 { code: 'AN', name: 'Andaman & Nicobar Islands' },
 { code: 'CH', name: 'Chandigarh' },
 { code: 'DN', name: 'Dadra & Nagar Haveli' },
 { code: 'DD', name: 'Daman & Diu' },
 { code: 'DL', name: 'Delhi' },
 { code: 'JK', name: 'Jammu & Kashmir' },
 { code: 'LA', name: 'Ladakh' },
 { code: 'LD', name: 'Lakshadweep' },
 { code: 'PY', name: 'Puducherry' },
];

export const DEFAULT_SYSTEM_CATEGORIES: Omit<SystemCategory, 'id'>[] = [
 { slug: 'office-supplies', name: 'Office Supplies', type: 'expense', group: 'office', gstRate: 18 },
 { slug: 'travel-transport', name: 'Travel & Transport', type: 'expense', group: 'travel', gstRate: 5 },
 { slug: 'meals-entertainment', name: 'Meals & Entertainment', type: 'expense', group: 'food', gstRate: 5 },
 { slug: 'electricity-utilities', name: 'Electricity & Utilities', type: 'expense', group: 'utilities', gstRate: 18 },
 { slug: 'internet-phone', name: 'Internet & Phone', type: 'expense', group: 'utilities', gstRate: 18 },
 { slug: 'marketing-advertising', name: 'Marketing & Advertising', type: 'expense', group: 'marketing', gstRate: 18 },
 { slug: 'software-subscriptions', name: 'Software & Subscriptions', type: 'expense', group: 'software', gstRate: 18 },
 { slug: 'equipment-hardware', name: 'Equipment & Hardware', type: 'expense', group: 'equipment', gstRate: 18 },
 { slug: 'professional-services', name: 'Professional Services', type: 'expense', group: 'professional', gstRate: 18 },
 { slug: 'salary-wages', name: 'Salary & Wages', type: 'expense', group: 'salary', gstRate: null },
 { slug: 'rent-office', name: 'Rent & Office Space', type: 'expense', group: 'office', gstRate: null },
 { slug: 'insurance', name: 'Insurance', type: 'expense', group: 'professional', gstRate: 18 },
 { slug: 'fuel', name: 'Fuel', type: 'expense', group: 'travel', gstRate: 5 },
 { slug: 'courier-shipping', name: 'Courier & Shipping', type: 'expense', group: 'other', gstRate: 18 },
 { slug: 'training-courses', name: 'Training & Courses', type: 'expense', group: 'professional', gstRate: 18 },
 { slug: 'raw-materials', name: 'Raw Materials & Inventory', type: 'expense', group: 'other', gstRate: 18 },
 { slug: 'client-payment', name: 'Client Payment', type: 'income', group: 'client_payment', gstRate: null },
 { slug: 'freelance-project', name: 'Freelance Project', type: 'income', group: 'client_payment', gstRate: null },
 { slug: 'consulting', name: 'Consulting', type: 'income', group: 'professional', gstRate: null },
 { slug: 'royalties', name: 'Royalties', type: 'income', group: 'other', gstRate: null },
 { slug: 'interest-income', name: 'Interest Income', type: 'income', group: 'other', gstRate: null },
];
