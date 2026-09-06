# Khatabook AI — Database Schema (PostgreSQL + Supabase)

> **Stack:** PostgreSQL 15+, Supabase (Auth, Storage, Edge Functions)
> **Conventions:** UUID v4 primary keys, `created_at` / `updated_at` timestamps, `user_id` references `auth.users(id)` via Supabase Auth, JSONB for flexible schemas (GST details, line items, extracted OCR data).

---

## Table of Contents

1. [Extensions & Setup](#extensions--setup)
2. [Users & Businesses](#users--businesses)
3. [Receipts](#receipts)
4. [Invoices](#invoices)
5. [Expenses](#expenses)
6. [Payments](#payments)
7. [Categories](#categories)
8. [GST Returns](#gst-returns)
9. [Reminders](#reminders)
10. [Row Level Security Policies](#row-level-security-policies)
11. [Indexes](#indexes)
12. [Seed Data](#seed-data)
13. [ER Diagram (Mermaid)](#er-diagram)

---

## Extensions & Setup

```sql
-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- Optional: Full-text search on raw_text fields
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
```

---

## Users & Businesses

### `users` (extends Supabase Auth)

Supabase manages the core user in `auth.users`. This table stores profile and plan data linked 1:1.

```sql
CREATE TABLE public.users (
 id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,

 -- Identity
 email TEXT UNIQUE,
 phone TEXT UNIQUE,
 name TEXT NOT NULL,
 avatar_url TEXT,

 -- Profile
 language TEXT DEFAULT 'en' CHECK (language IN ('en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa')),
 timezone TEXT DEFAULT 'Asia/Kolkata',

 -- Subscription
 plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'business')),
 plan_started_at TIMESTAMPTZ,
 plan_expires_at TIMESTAMPTZ,

 -- Usage tracking (for rate limits / quota)
 receipts_scanned_this_month INT DEFAULT 0,
 invoices_created_this_month INT DEFAULT 0,

 -- Onboarding
 onboarding_completed BOOLEAN DEFAULT FALSE,
 onboarded_at TIMESTAMPTZ,

 -- Metadata
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
 NEW.updated_at = NOW();
 RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
 BEFORE UPDATE ON public.users
 FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
```

### `businesses`

```sql
CREATE TABLE public.businesses (
 id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
 user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

 -- Core info
 name TEXT NOT NULL,
 type TEXT DEFAULT 'individual' CHECK (type IN ('individual', 'proprietorship', 'partnership', 'llp', 'pvt_ltd', 'opc')),
 industry TEXT,

 -- GST
 gstin TEXT,
 gstin_verified BOOLEAN DEFAULT FALSE,
 gst_registration_type TEXT CHECK (gst_registration_type IN ('regular', 'composition', 'casual', 'non_resident', 'unregistered')),

 -- Address
 address_line1 TEXT,
 address_line2 TEXT,
 city TEXT,
 state TEXT NOT NULL DEFAULT 'Maharashtra',
 state_code TEXT NOT NULL DEFAULT '27', -- First 2 digits of GSTIN
 pincode TEXT,
 country TEXT DEFAULT 'India',

 -- Financial defaults
 currency TEXT DEFAULT 'INR',
 fiscal_year_start TEXT DEFAULT '04-01', -- April 1st

 -- Bank details (optional, for invoice templates)
 bank_name TEXT,
 account_number TEXT,
 ifsc_code TEXT,
 upi_id TEXT,

 -- Status
 is_default BOOLEAN DEFAULT TRUE,
 is_active BOOLEAN DEFAULT TRUE,

 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_businesses_user_id ON public.businesses(user_id);
CREATE UNIQUE INDEX idx_businesses_user_default ON public.businesses(user_id) WHERE is_default = TRUE;
```

### `users_businesses` (Many-to-Many — team/accountant access)

```sql
CREATE TABLE public.users_businesses (
 id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
 user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
 business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,

 role TEXT DEFAULT 'viewer' CHECK (role IN ('owner', 'admin', 'accountant', 'viewer')),
 invited_by UUID REFERENCES public.users(id),
 invited_at TIMESTAMPTZ DEFAULT NOW(),
 accepted_at TIMESTAMPTZ,

 UNIQUE(user_id, business_id)
);

CREATE INDEX idx_users_businesses_user ON public.users_businesses(user_id);
CREATE INDEX idx_users_businesses_business ON public.users_businesses(business_id);
```

---

## Receipts

```sql
CREATE TABLE public.receipts (
 id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

 user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
 business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL,

 -- Storage
 image_url TEXT NOT NULL,
 image_width INT,
 image_height INT,
 image_format TEXT,

 -- Raw OCR output (before AI extraction)
 raw_text TEXT,
 raw_text_confidence FLOAT,

 -- AI-extracted structured data (JSONB)
 extracted_data JSONB DEFAULT '{}'::jsonb,
 -- Example extracted_data shape:
 -- {
 -- "vendor": "Big Bazaar",
 -- "vendor_address": "Shop 12, Andheri West, Mumbai",
 -- "date": "2024-01-15",
 -- "time": "14:30:00",
 -- "total": 2450.00,
 -- "subtotal": 2200.00,
 -- "tax": 250.00,
 -- "items": [
 -- {"name": "Rice 5kg", "qty": 1, "rate": 450, "amount": 450},
 -- {"name": "Cooking Oil 1L", "qty": 2, "rate": 875, "amount": 1750}
 -- ],
 -- "payment_method": "UPI",
 -- "invoice_number": "BB-2024-001234"
 -- }

 -- Flattened fields (denormalized for fast queries)
 category TEXT,
 amount NUMERIC(12, 2),
 date DATE,
 vendor TEXT,
 payment_method TEXT,

 -- GST breakdown from receipt
 gst_details JSONB DEFAULT '{}'::jsonb,
 -- Example gst_details shape:
 -- {
 -- "cgst": [{"rate": 2.5, "amount": 56.25}, {"rate": 6, "amount": 129.00}],
 -- "sgst": [{"rate": 2.5, "amount": 56.25}, {"rate": 6, "amount": 129.00}],
 -- "igst": [],
 -- "total_tax": 370.50
 -- }

 -- Classification
 is_expense BOOLEAN DEFAULT TRUE,
 tags TEXT[] DEFAULT '{}',
 notes TEXT,

 -- AI processing status
 ai_processing_status TEXT DEFAULT 'pending'
 CHECK (ai_processing_status IN ('pending', 'processing', 'completed', 'failed', 'review_required')),
 ai_processing_error TEXT,
 ai_confidence_score FLOAT CHECK (ai_confidence_score >= 0 AND ai_confidence_score <= 100),
 reviewed BOOLEAN DEFAULT FALSE,

 -- Versioning for re-scans
 version INT DEFAULT 1,
 parent_receipt_id UUID REFERENCES public.receipts(id),

 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_receipts_user_id ON public.receipts(user_id);
CREATE INDEX idx_receipts_business_id ON public.receipts(business_id);
CREATE INDEX idx_receipts_date ON public.receipts(date);
CREATE INDEX idx_receipts_category ON public.receipts(category);
CREATE INDEX idx_receipts_vendor ON public.receipts(vendor);
CREATE INDEX idx_receipts_ai_status ON public.receipts(ai_processing_status);
CREATE INDEX idx_receipts_amount ON public.receipts(amount);

-- GIN index for JSONB extracted_data search
CREATE INDEX idx_receipts_extracted_data ON public.receipts USING GIN (extracted_data);
CREATE INDEX idx_receipts_gst_details ON public.receipts USING GIN (gst_details);

-- Range index for date-based filtering per user
CREATE INDEX idx_receipts_user_date ON public.receipts(user_id, date);

-- Trigram index for vendor text search
CREATE INDEX idx_receipts_vendor_trgm ON public.receipts USING GIN (vendor gin_trgm_ops);

CREATE TRIGGER receipts_updated_at
 BEFORE UPDATE ON public.receipts
 FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
```

---

## Invoices

```sql
CREATE TABLE public.invoices (
 id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

 user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
 business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,

 -- Invoice identity
 invoice_number TEXT NOT NULL,
 invoice_type TEXT DEFAULT 'invoice' CHECK (invoice_type IN ('invoice', 'estimate', 'credit_note', 'debit_note')),
 invoice_series TEXT DEFAULT 'INV',

 -- Auto-incrementing counter per series per business
 invoice_number_int INT GENERATED ALWAYS AS (
 CAST(SUBSTRING(invoice_number FROM '\\d+$') AS INT)
 ) STORED,

 -- Client details (denormalized snapshot)
 client_name TEXT NOT NULL,
 client_email TEXT,
 client_phone TEXT,
 client_address JSONB DEFAULT '{}'::jsonb,
 client_gstin TEXT,
 client_state TEXT,
 client_state_code TEXT,

 -- Line items
 items JSONB NOT NULL DEFAULT '[]'::jsonb,
 -- Example items shape:
 -- [
 -- {
 -- "description": "Web Development Services",
 -- "hsn_sac": "998314",
 -- "quantity": 1,
 -- "unit": "hours",
 -- "rate": 500,
 -- "discount": 50,
 -- "taxable_value": 450,
 -- "cgst_rate": 9,
 -- "cgst_amount": 40.50,
 -- "sgst_rate": 9,
 -- "sgst_amount": 40.50,
 -- "igst_rate": 0,
 -- "igst_amount": 0,
 -- "total": 531
 -- }
 -- ]

 -- Amounts
 subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
 discount_amount NUMERIC(12, 2) DEFAULT 0,
 discount_type TEXT DEFAULT 'flat' CHECK (discount_type IN ('flat', 'percent')),
 cgst NUMERIC(12, 2) DEFAULT 0,
 sgst NUMERIC(12, 2) DEFAULT 0,
 igst NUMERIC(12, 2) DEFAULT 0,
 total_tax NUMERIC(12, 2) DEFAULT 0,
 total NUMERIC(12, 2) NOT NULL DEFAULT 0,
 amount_in_words TEXT,
 round_off NUMERIC(12, 2) DEFAULT 0,
 grand_total NUMERIC(12, 2) NOT NULL DEFAULT 0,

 -- Terms & notes
 terms_conditions TEXT,
 notes TEXT,
 footer_text TEXT,

 -- Important dates
 issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
 due_date DATE,
 place_of_supply TEXT,

 -- Status
 status TEXT DEFAULT 'draft'
 CHECK (status IN ('draft', 'sent', 'viewed', 'partial', 'paid', 'overdue', 'cancelled', 'refunded')),
 viewed_at TIMESTAMPTZ,

 -- Payment tracking
 amount_paid NUMERIC(12, 2) DEFAULT 0,
 balance_due NUMERIC(12, 2) GENERATED ALWAYS AS (grand_total - COALESCE(amount_paid, 0)) STORED,

 -- e-invoice & e-way bill (GSTN integration)
 einvoice_irn TEXT,
 einvoice_ack_no TEXT,
 einvoice_ack_date TIMESTAMPTZ,
 eway_bill_no TEXT,

 -- PDF storage
 pdf_url TEXT,

 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Unique constraint: invoice_number must be unique per business
CREATE UNIQUE INDEX idx_invoices_business_number ON public.invoices(business_id, invoice_number);

CREATE INDEX idx_invoices_user_id ON public.invoices(user_id);
CREATE INDEX idx_invoices_business_id ON public.invoices(business_id);
CREATE INDEX idx_invoices_status ON public.invoices(status);
CREATE INDEX idx_invoices_due_date ON public.invoices(due_date);
CREATE INDEX idx_invoices_issue_date ON public.invoices(issue_date);
CREATE INDEX idx_invoices_client_gstin ON public.invoices(client_gstin);

-- GIN index for items JSONB
CREATE INDEX idx_invoices_items ON public.invoices USING GIN (items);

CREATE TRIGGER invoices_updated_at
 BEFORE UPDATE ON public.invoices
 FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
```

### `invoice_counters` (for auto-incrementing invoice numbers)

```sql
CREATE TABLE public.invoice_counters (
 id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
 business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
 series TEXT NOT NULL DEFAULT 'INV',
 last_number INT NOT NULL DEFAULT 0,

 UNIQUE(business_id, series)
);
```

---

## Expenses

```sql
CREATE TABLE public.expenses (
 id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

 user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
 business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL,

 -- Classification
 category TEXT NOT NULL,
 subcategory TEXT,
 description TEXT,

 -- Amount
 amount NUMERIC(12, 2) NOT NULL,
 currency TEXT DEFAULT 'INR',

 -- GST input claim
 is_input_tax_credit BOOLEAN DEFAULT FALSE,
 itc_available NUMERIC(12, 2) DEFAULT 0,
 gst_details JSONB DEFAULT '{}'::jsonb,
 -- Same shape as receipts.gst_details

 -- Linked receipt
 receipt_id UUID REFERENCES public.receipts(id) ON DELETE SET NULL,
 receipt_url TEXT,

 -- Vendor
 vendor_name TEXT,
 vendor_gstin TEXT,

 -- Date
 date DATE NOT NULL DEFAULT CURRENT_DATE,

 -- Payment
 payment_method TEXT CHECK (payment_method IN ('cash', 'upi', 'bank_transfer', 'card', 'cheque', 'other')),
 reference_number TEXT,

 -- Billable to client
 is_billable BOOLEAN DEFAULT FALSE,
 billed_invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,

 -- Attachments
 attachments JSONB DEFAULT '[]'::jsonb,

 tags TEXT[] DEFAULT '{}',
 notes TEXT,

 -- Recurring expense
 is_recurring BOOLEAN DEFAULT FALSE,
 recurrence_rule TEXT, -- iCal RRULE format
 parent_expense_id UUID REFERENCES public.expenses(id),

 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_expenses_user_id ON public.expenses(user_id);
CREATE INDEX idx_expenses_business_id ON public.expenses(business_id);
CREATE INDEX idx_expenses_date ON public.expenses(date);
CREATE INDEX idx_expenses_category ON public.expenses(category);
CREATE INDEX idx_expenses_vendor ON public.expenses(vendor_name);
CREATE INDEX idx_expenses_receipt_id ON public.expenses(receipt_id);
CREATE INDEX idx_expenses_billed_invoice ON public.expenses(billed_invoice_id);

CREATE TRIGGER expenses_updated_at
 BEFORE UPDATE ON public.expenses
 FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
```

---

## Payments

```sql
CREATE TABLE public.payments (
 id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

 user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
 business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
 invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,

 -- Amount
 amount NUMERIC(12, 2) NOT NULL,
 currency TEXT DEFAULT 'INR',
 payment_method TEXT NOT NULL CHECK (payment_method IN (
 'cash', 'upi', 'bank_transfer', 'card', 'cheque',
 'razorpay', 'paytm', 'phonepe', 'gpay', 'neft', 'rtgs', 'imps', 'other'
 )),

 -- Payment method details
 upi_txn_id TEXT,
 utr_number TEXT,
 bank_ref_number TEXT,
 cheque_number TEXT,
 card_last_four TEXT,

 -- Gateway (Razorpay, etc.)
 gateway TEXT CHECK (gateway IN ('razorpay', 'paypal', 'stripe', 'manual')),
 gateway_payment_id TEXT,
 gateway_order_id TEXT,
 gateway_signature TEXT,

 -- Status
 status TEXT DEFAULT 'pending'
 CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'refunded', 'cancelled')),

 -- Timestamps
 paid_at TIMESTAMPTZ,
 failed_at TIMESTAMPTZ,
 refunded_at TIMESTAMPTZ,

 -- Notes
 notes TEXT,

 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_invoice_id ON public.payments(invoice_id);
CREATE INDEX idx_payments_user_id ON public.payments(user_id);
CREATE INDEX idx_payments_status ON public.payments(status);
CREATE INDEX idx_payments_gateway_id ON public.payments(gateway_payment_id);
CREATE INDEX idx_payments_utr ON public.payments(utr_number);
CREATE INDEX idx_payments_paid_at ON public.payments(paid_at);

CREATE TRIGGER payments_updated_at
 BEFORE UPDATE ON public.payments
 FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
```

---

## Categories

```sql
CREATE TABLE public.categories (
 id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

 user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

 name TEXT NOT NULL,
 type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
 parent_id UUID REFERENCES public.categories(id),

 -- UI
 color TEXT DEFAULT '#6366f1',
 icon TEXT DEFAULT '📁',

 -- System categories (cannot be deleted)
 is_system BOOLEAN DEFAULT FALSE,

 -- Sort order
 sort_order INT DEFAULT 0,

 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

 UNIQUE(user_id, name, type)
);

CREATE INDEX idx_categories_user_id ON public.categories(user_id);
CREATE INDEX idx_categories_user_type ON public.categories(user_id, type);
```

---

## GST Returns

```sql
CREATE TABLE public.gst_returns (
 id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

 user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
 business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,

 -- Period
 quarter TEXT NOT NULL, -- e.g., "Q1-2024", format: Q{1-4}-{YYYY}
 financial_year TEXT NOT NULL, -- e.g., "2024-25"

 -- GSTR-1 (Outward supplies)
 gstr1_data JSONB DEFAULT '{}'::jsonb,
 -- Example:
 -- {
 -- "b2b_invoices": [...],
 -- "b2cl_invoices": [...],
 -- "b2cs_invoices": [...],
 -- "cdnr_invoices": [...],
 -- "total_taxable_value": 500000,
 -- "total_cgst": 22500,
 -- "total_sgst": 22500,
 -- "total_igst": 0
 -- }
 gstr1_status TEXT DEFAULT 'draft'
 CHECK (gstr1_status IN ('draft', 'calculated', 'filed', 'amended')),
 gstr1_filed_at TIMESTAMPTZ,
 gstr1_arn TEXT, -- Acknowledgement Reference Number

 -- GSTR-3B (Monthly summary)
 gstr3b_data JSONB DEFAULT '{}'::jsonb,
 -- Example:
 -- {
 -- "outward_supplies": {"taxable": 500000, "cgst": 22500, "sgst": 22500, "igst": 0},
 -- "inward_supplies": {"taxable": 100000, "cgst": 4500, "sgst": 4500, "igst": 0},
 -- "itc_available": 9000,
 -- "itc_claimed": 8000,
 -- "net_cash_liability": 41000
 -- }
 gstr3b_status TEXT DEFAULT 'draft'
 CHECK (gstr3b_status IN ('draft', 'calculated', 'filed', 'amended')),
 gstr3b_filed_at TIMESTAMPTZ,
 gstr3b_arn TEXT,

 -- Computed totals (materialized for fast queries)
 total_outward_supplies NUMERIC(14, 2) DEFAULT 0,
 total_inward_supplies NUMERIC(14, 2) DEFAULT 0,
 net_liability NUMERIC(14, 2) DEFAULT 0,

 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

 UNIQUE(user_id, business_id, quarter)
);

CREATE INDEX idx_gst_returns_user ON public.gst_returns(user_id);
CREATE INDEX idx_gst_returns_business ON public.gst_returns(business_id);
CREATE INDEX idx_gst_returns_quarter ON public.gst_returns(quarter);
CREATE INDEX idx_gst_returns_gstr1_data ON public.gst_returns USING GIN (gstr1_data);
CREATE INDEX idx_gst_returns_gstr3b_data ON public.gst_returns USING GIN (gstr3b_data);
```

---

## Reminders

```sql
CREATE TABLE public.reminders (
 id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

 user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
 invoice_id UUID REFERENCES public.invoices(id) ON DELETE CASCADE,
 expense_id UUID REFERENCES public.expenses(id) ON DELETE CASCADE,

 type TEXT NOT NULL CHECK (type IN (
 'invoice_due_1day', 'invoice_due_1day_whatsapp',
 'invoice_due_3days', 'invoice_due_3days_whatsapp',
 'invoice_due_7days', 'invoice_due_7days_whatsapp',
 'invoice_due_overdue', 'invoice_due_overdue_whatsapp',
 'payment_received', 'gst_due',
 'expense_report', 'custom'
 )),

 -- Scheduling
 scheduled_at TIMESTAMPTZ NOT NULL,
 sent_at TIMESTAMPTZ,
 status TEXT DEFAULT 'pending'
 CHECK (status IN ('pending', 'sent', 'failed', 'cancelled', 'skipped')),

 -- Delivery
 channel TEXT CHECK (channel IN ('email', 'whatsapp', 'sms', 'push')),
 recipient TEXT, -- email address or phone number

 -- Content
 subject TEXT,
 body_text TEXT,
 body_html TEXT,

 -- Error tracking
 error_message TEXT,
 retry_count INT DEFAULT 0,

 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reminders_user_id ON public.reminders(user_id);
CREATE INDEX idx_reminders_invoice_id ON public.reminders(invoice_id);
CREATE INDEX idx_reminders_status ON public.reminders(status);
CREATE INDEX idx_reminders_scheduled_at ON public.reminders(scheduled_at);
CREATE INDEX idx_reminders_type ON public.reminders(type);
```

---

## Audit Log (Optional)

```sql
CREATE TABLE public.audit_log (
 id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

 user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
 actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,

 action TEXT NOT NULL, -- 'create', 'update', 'delete', 'view', 'export', 'scan'
 entity_type TEXT NOT NULL, -- 'receipt', 'invoice', 'expense', 'payment', 'gst_return'
 entity_id UUID NOT NULL,

 changes JSONB DEFAULT '{}'::jsonb,
 -- { "field": {"old": "value", "new": "value"} }

 ip_address TEXT,
 user_agent TEXT,

 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_log_user ON public.audit_log(user_id);
CREATE INDEX idx_audit_log_entity ON public.audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_log_created ON public.audit_log(created_at);
```

---

## Row Level Security Policies

Enable RLS on all tables:

```sql
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users_businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
```

### Users

```sql
-- Users can view and update their own profile
CREATE POLICY "Users view own profile"
 ON public.users FOR SELECT
 USING (auth.uid() = id);

CREATE POLICY "Users update own profile"
 ON public.users FOR UPDATE
 USING (auth.uid() = id);

-- Insert handled by trigger on auth.users creation
CREATE POLICY "Users insert own profile"
 ON public.users FOR INSERT
 WITH CHECK (auth.uid() = id);
```

### Businesses

```sql
-- View: owner or team member
CREATE POLICY "View businesses"
 ON public.businesses FOR SELECT
 USING (
 EXISTS (
 SELECT 1 FROM public.users_businesses ub
 WHERE ub.business_id = businesses.id
 AND ub.user_id = auth.uid()
 AND ub.accepted_at IS NOT NULL
 )
 );

-- Insert: any authenticated user (for their first business)
CREATE POLICY "Insert own businesses"
 ON public.businesses FOR INSERT
 WITH CHECK (
 auth.uid() = user_id
 AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid())
 );

-- Update: owner or admin
CREATE POLICY "Update businesses"
 ON public.businesses FOR UPDATE
 USING (
 EXISTS (
 SELECT 1 FROM public.users_businesses ub
 WHERE ub.business_id = businesses.id
 AND ub.user_id = auth.uid()
 AND ub.role IN ('owner', 'admin')
 AND ub.accepted_at IS NOT NULL
 )
 );

-- Delete: owner only
CREATE POLICY "Delete businesses"
 ON public.businesses FOR DELETE
 USING (
 EXISTS (
 SELECT 1 FROM public.users_businesses ub
 WHERE ub.business_id = businesses.id
 AND ub.user_id = auth.uid()
 AND ub.role = 'owner'
 AND ub.accepted_at IS NOT NULL
 )
 );
```

### Receipts, Invoices, Expenses, Payments, Reminders, GST Returns

*(All follow the same pattern — view/edit based on `users_businesses` membership)*

```sql
-- Generic helper function for business membership check
CREATE OR REPLACE FUNCTION public.has_business_access(_business_id UUID, _min_role TEXT DEFAULT 'viewer')
RETURNS BOOLEAN AS $$
BEGIN
 RETURN EXISTS (
 SELECT 1 FROM public.users_businesses ub
 WHERE ub.business_id = _business_id
 AND ub.user_id = auth.uid()
 AND (
 _min_role = 'viewer'
 OR ub.role IN (
 _min_role,
 CASE WHEN _min_role = 'accountant' THEN 'accountant' END,
 CASE WHEN _min_role = 'admin' THEN 'admin', 'accountant' END,
 CASE WHEN _min_role = 'owner' THEN 'owner', 'admin', 'accountant' END
 )
 )
 AND ub.accepted_at IS NOT NULL
 );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Receipts: full CRUD for members
CREATE POLICY "receipts_select" ON public.receipts
 FOR SELECT USING (
 user_id = auth.uid()
 OR has_business_access(business_id, 'viewer')
 );

CREATE POLICY "receipts_insert" ON public.receipts
 FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "receipts_update" ON public.receipts
 FOR UPDATE USING (
 user_id = auth.uid()
 OR has_business_access(business_id, 'accountant')
 );

CREATE POLICY "receipts_delete" ON public.receipts
 FOR DELETE USING (user_id = auth.uid());
```

Apply the same pattern to `invoices`, `expenses`, `payments`, `reminders`, `gst_returns`, and `categories`.

### Categories

```sql
CREATE POLICY "categories_select" ON public.categories
 FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "categories_insert" ON public.categories
 FOR INSERT WITH CHECK (
 user_id = auth.uid()
 AND NOT is_system -- system categories created by seed
 );

CREATE POLICY "categories_update" ON public.categories
 FOR UPDATE USING (
 user_id = auth.uid()
 AND NOT is_system
 );

CREATE POLICY "categories_delete" ON public.categories
 FOR DELETE USING (user_id = auth.uid() AND NOT is_system);
```

---

## Indexes Summary

| Table | Index | Purpose |
|---|---|---|
| `receipts` | `user_id, date` | User's receipts by date range |
| `receipts` | `vendor gin_trgm_ops` | Vendor search |
| `receipts` | `extracted_data GIN` | JSONB queries |
| `receipts` | `gst_details GIN` | GST tax rate searches |
| `invoices` | `business_id, invoice_number` | Unique invoice lookups |
| `invoices` | `status, due_date` | Dashboard overdue queries |
| `invoices` | `client_gstin` | GSTN sync |
| `invoices` | `items GIN` | Item searches |
| `expenses` | `user_id, date` | Expense reports by period |
| `payments` | `invoice_id` | Payment history |
| `payments` | `gateway_payment_id` | Webhook lookups |
| `gst_returns` | `user_id, business_id, quarter` | Unique per period |
| `audit_log` | `entity_type, entity_id, created_at` | Audit trail queries |

---

## Seed Data

```sql
-- System categories (shared across all users, inserted on signup via trigger)
INSERT INTO public.categories (user_id, name, type, color, icon, is_system) VALUES
 (uuid_generate_v4(), 'Sales / Revenue', 'income', '#10b981', '💰', TRUE),
 (uuid_generate_v4(), 'Professional Fees', 'income', '#3b82f6', '💼', TRUE),
 (uuid_generate_v4(), 'Consulting', 'income', '#8b5cf6', '📊', TRUE),
 (uuid_generate_v4(), 'Freelance Income', 'income', '#06b6d4', '💻', TRUE),
 (uuid_generate_v4(), 'Rent', 'expense', '#ef4444', '🏢', TRUE),
 (uuid_generate_v4(), 'Office Supplies', 'expense', '#f97316', '📎', TRUE),
 (uuid_generate_v4(), 'Travel', 'expense', '#eab308', '✈️', TRUE),
 (uuid_generate_v4(), 'Utilities', 'expense', '#22c55e', '💡', TRUE),
 (uuid_generate_v4(), 'Software / SaaS', 'expense', '#6366f1', '🖥️', TRUE),
 (uuid_generate_v4(), 'Marketing', 'expense', '#ec4899', '📢', TRUE),
 (uuid_generate_v4(), 'Salaries', 'expense', '#14b8a6', '👥', TRUE),
 (uuid_generate_v4(), 'Internet', 'expense', '#0ea5e9', '🌐', TRUE),
 (uuid_generate_v4(), 'Equipment', 'expense', '#a855f7', '🔧', TRUE),
 (uuid_generate_v4(), 'Meals & Entertainment', 'expense', '#f43f5e', '🍽️', TRUE),
 (uuid_generate_v4(), 'Transportation', 'expense', '#84cc16', '🚗', TRUE);

-- Note: user_id for system categories uses a sentinel UUID.
-- In practice, create user-specific categories on signup via an Edge Function.
```

### PostgREST Comment Annotations

```sql
COMMENT ON TABLE public.receipts IS 'Scanned receipts with OCR-extracted data';
COMMENT ON TABLE public.invoices IS 'Invoices with GST-computed line items';
COMMENT ON TABLE public.expenses IS 'Business expenses with ITC tracking';
COMMENT ON TABLE public.payments IS 'Invoice payments via multiple methods';
COMMENT ON TABLE public.gst_returns IS 'GST returns (GSTR-1, GSTR-3B) per quarter';
```

---

## ER Diagram

```mermaid
erDiagram
 users ||--o{ businesses : "owns"
 users ||--o{ receipts : "scans"
 users ||--o{ invoices : "creates"
 users ||--o{ expenses : "records"
 users ||--o{ categories : "defines"
 users ||--o{ gst_returns : "files"
 users ||--o{ reminders : "receives"
 users ||--o{ payments : "receives"

 businesses ||--o{ receipts : "has"
 businesses ||--o{ invoices : "issues"
 businesses ||--o{ expenses : "has"
 businesses ||--o{ payments : "has"
 businesses ||--o{ gst_returns : "files"

 invoices ||--o{ payments : "receives"
 invoices ||--o{ reminders : "triggers"
 receipts ||--o| expenses : "converts_to"
 expenses ||--o| invoices : "billed_to"

 users_businesses }o--|| users : "links"
 users_businesses }o--|| businesses : "links"
 categories }o--|| categories : "parent_child"
```

---

## Migration Checklist

```sql
-- Run in order:
-- 001_extensions.sql
-- 002_users.sql
-- 003_businesses.sql
-- 004_receipts.sql
-- 005_invoices.sql
-- 006_expenses.sql
-- 007_payments.sql
-- 008_categories.sql
-- 009_gst_returns.sql
-- 010_reminders.sql
-- 011_audit_log.sql
-- 012_rls_policies.sql
-- 013_indexes.sql
-- 014_seed_data.sql
-- 015_functions.sql (set_updated_at, has_business_access)
```
