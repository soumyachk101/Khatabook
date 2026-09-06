/**
 * Khatabook AI — Shared System Constants
 */

export const GST_RATES = [0, 5, 12, 18, 28] as const;

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Office Supplies',
  'Rent & Utilities',
  'Software & SaaS',
  'Travel & Lodging',
  'Meals & Entertainment',
  'Advertising & Marketing',
  'Professional Services',
  'Hardware & Equipment',
  'Miscellaneous',
] as const;

export const DEFAULT_INCOME_CATEGORIES = [
  'Consulting Services',
  'Product Sales',
  'Software Development',
  'Subscription / Retainer',
  'Affiliate & Referrals',
  'Other Income',
] as const;

export const SUPPORTED_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'] as const;
export const DEFAULT_CURRENCY = 'INR';

export const INVOICE_STATUSES = ['draft', 'sent', 'paid', 'overdue'] as const;
export const PAYMENT_METHODS = ['upi', 'card', 'netbanking', 'cash'] as const;
