/**
 * Khatabook AI — Shared Domain Types & Contracts
 */

export type StatusType = 'paid' | 'pending' | 'overdue' | 'draft' | 'processing';

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  plan: 'free' | 'pro' | 'business';
  createdAt: Date | string;
}

export interface Business {
  id: string;
  userId: string;
  name: string;
  gstin?: string;
  address?: string;
  type: 'individual' | 'proprietorship' | 'llp' | 'company';
  createdAt: Date | string;
}

export interface ReceiptItem {
  name: string;
  quantity: number;
  price: number;
}

export interface ExtractedReceiptData {
  vendor?: string;
  date?: string;
  items?: ReceiptItem[];
  subtotal?: number;
  tax?: number;
  total?: number;
  paymentMethod?: string;
}

export interface GSTDetails {
  gstin?: string;
  cgst?: number;
  sgst?: number;
  igst?: number;
  totalGst?: number;
}

export interface Receipt {
  id: string;
  userId?: string;
  businessId?: string;
  imageUrl?: string;
  imageUri?: string;
  rawText?: string;
  extractedData?: ExtractedReceiptData;
  category: string;
  amount: number;
  date: Date | string;
  vendor?: string;
  paymentMode?: string;
  gstDetails?: GSTDetails;
  status: StatusType;
  createdAt: Date | string;
}

export interface InvoiceItem {
  name: string;
  description?: string;
  quantity: number;
  rate: number;
  amount: number;
  gstRate: number;
}

export interface Invoice {
  id: string;
  userId: string;
  businessId?: string;
  invoiceNumber: string;
  clientName: string;
  clientGstin?: string;
  items: InvoiceItem[];
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  dueDate: Date | string;
  createdAt: Date | string;
}

export interface Expense {
  id: string;
  userId: string;
  businessId?: string;
  category: string;
  amount: number;
  description: string;
  receiptUrl?: string;
  date: Date | string;
  createdAt: Date | string;
}

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  method: 'upi' | 'card' | 'netbanking' | 'cash';
  upiTxnId?: string;
  status: 'pending' | 'completed' | 'failed';
  paidAt?: Date | string;
  createdAt: Date | string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  type: 'income' | 'expense';
  color: string;
  icon: string;
}

export interface Transaction {
  id: string;
  type: 'receipt' | 'invoice' | 'expense';
  title: string;
  amount: number;
  date: string;
  status: StatusType;
  icon: string;
}

export interface StatCardData {
  label: string;
  value: string;
  rawValue: number;
  trend: string;
  trendUp: boolean;
  icon: string;
  color: 'primary' | 'success' | 'accent' | 'error';
}

export interface NavItem {
  label: string;
  href: string;
  icon: string;
  activeIcon: string;
}

// AI Extraction & GST Interfaces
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
