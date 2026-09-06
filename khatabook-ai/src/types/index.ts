export interface User {
 id: string;
 email: string;
 name: string;
 phone?: string;
 plan: 'free' | 'pro' | 'business';
 createdAt: Date;
}

export interface Business {
 id: string;
 userId: string;
 name: string;
 gstin?: string;
 address?: string;
 type: 'individual' | 'proprietorship' | 'llp' | 'company';
 createdAt: Date;
}

export interface Receipt {
 id: string;
 userId: string;
 businessId?: string;
 imageUrl: string;
 rawText?: string;
 extractedData: ExtractedReceiptData;
 category: string;
 amount: number;
 date: Date;
 vendor?: string;
 gstDetails?: GSTDetails;
 createdAt: Date;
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

export interface ReceiptItem {
 name: string;
 quantity: number;
 price: number;
}

export interface GSTDetails {
 gstin?: string;
 cgst?: number;
 sgst?: number;
 igst?: number;
 totalGst?: number;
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
 dueDate: Date;
 createdAt: Date;
}

export interface InvoiceItem {
 name: string;
 description?: string;
 quantity: number;
 rate: number;
 amount: number;
 gstRate: number;
}

export interface Expense {
 id: string;
 userId: string;
 businessId?: string;
 category: string;
 amount: number;
 description: string;
 receiptUrl?: string;
 date: Date;
 createdAt: Date;
}

export interface Payment {
 id: string;
 invoiceId: string;
 amount: number;
 method: 'upi' | 'card' | 'netbanking' | 'cash';
 upiTxnId?: string;
 status: 'pending' | 'completed' | 'failed';
 paidAt?: Date;
 createdAt: Date;
}

export interface Category {
 id: string;
 userId: string;
 name: string;
 type: 'income' | 'expense';
 color: string;
 icon: string;
}
