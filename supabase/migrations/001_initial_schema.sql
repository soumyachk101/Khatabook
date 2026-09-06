# =============================================================================
# Khatabook AI — Initial Database Schema Migration
# Supabase-compatible · PostgreSQL 15+
# =============================================================================

-- ==============================================================================
-- EXTENSIONS
-- ==============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ==============================================================================
-- HELPER FUNCTIONS
-- ==============================================================================

-- Updated-at helper (idempotent)
CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
 NEW.updated_at = NOW();
 RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auto-update invoice status based on payment totals
CREATE OR REPLACE FUNCTION update_invoice_payment_status()
RETURNS TRIGGER AS $$
DECLARE
 total_paid NUMERIC(12, 2);
 inv_grand_total NUMERIC(12, 2);
 current_status TEXT;
BEGIN
 SELECT grand_total INTO inv_grand_total
 FROM invoices WHERE id = NEW.invoice_id;

 SELECT COALESCE(SUM(amount), 0) INTO total_paid
 FROM payments
 WHERE invoice_id = NEW.invoice_id
 AND status = 'completed';

 SELECT status INTO current_status
 FROM invoices WHERE id = NEW.invoice_id;

 IF total_paid >= inv_grand_total AND current_status NOT IN ('paid', 'cancelled', 'void') THEN
 UPDATE invoices SET status = 'paid', updated_at = NOW() WHERE id = NEW.invoice_id;
 ELSIF total_paid > 0 AND total_paid < inv_grand_total AND current_status NOT IN ('partial', 'paid', 'cancelled', 'void') THEN
 UPDATE invoices SET status = 'partial', updated_at = NOW() WHERE id = NEW.invoice_id;
 END IF;

 RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Generic audit log trigger function
CREATE OR REPLACE FUNCTION log_audit()
RETURNS TRIGGER AS $$
BEGIN
 IF auth.uid() IS NOT NULL THEN
 INSERT INTO audit_logs (user_id, table_name, record_id, operation, old_values, new_values)
 VALUES (
 auth.uid(),
 TG_TABLE_NAME,
 COALESCE(NEW.id, OLD.id),
 TG_OP,
 CASE WHEN TG_OP = 'DELETE' THEN row_to_json(OLD) ELSE NULL END,
 CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN row_to_json(NEW) ELSE NULL END
 );
 END IF;
 RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- ==============================================================================
-- PROFILES (extends auth.users)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS profiles (
 id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 full_name TEXT NOT NULL,
 phone TEXT,
 avatar_url TEXT,
 preferred_language TEXT DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'mr', 'gu', 'bn')),
 currency TEXT DEFAULT 'INR',
 timezone TEXT DEFAULT 'Asia/Kolkata',
 gstin TEXT,
 gst_registration_type TEXT CHECK (
 gst_registration_type IN ('regular', 'composition', 'casual', 'non_resident', 'unregistered')
 ),
 gst_annual_turnover NUMERIC(15, 2),
 email_verified BOOLEAN DEFAULT FALSE,
 onboarding_completed BOOLEAN DEFAULT FALSE,
 free_trial_ends_at TIMESTAMPTZ,
 subscription_plan TEXT DEFAULT 'free' CHECK (
 subscription_plan IN ('free', 'starter', 'pro', 'enterprise')
 ),
 ai_credits_used INTEGER DEFAULT 0,
 ai_credits_limit INTEGER DEFAULT 50,
 created_at TIMESTAMPTZ DEFAULT NOW(),
 updated_at TIMESTAMPTZ DEFAULT NOW(),
 CONSTRAINT gstin_format CHECK (
 gstin IS NULL OR gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$'
 )
);

DROP TRIGGER IF EXISTS set_profiles_updated_at ON profiles;
CREATE TRIGGER set_profiles_updated_at
 BEFORE UPDATE ON profiles
 FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ==============================================================================
-- BUSINESSES
-- ==============================================================================
CREATE TABLE IF NOT EXISTS businesses (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 logo_url TEXT,
 tagline TEXT,
 address_line1 TEXT,
 address_line2 TEXT,
 city TEXT,
 state TEXT NOT NULL,
 pincode TEXT,
 country TEXT DEFAULT 'India',
 gstin TEXT,
 pan_number TEXT,
 udyam_registration TEXT,
 financial_year_start_month INTEGER DEFAULT 4,
 gst_applicable BOOLEAN DEFAULT TRUE,
 tcs_applicable BOOLEAN DEFAULT FALSE,
 tds_applicable BOOLEAN DEFAULT FALSE,
 default_payment_terms INTEGER DEFAULT 30,
 default_invoice_prefix TEXT DEFAULT 'INV',
 invoice_number_counter INTEGER DEFAULT 0,
 default_currency TEXT DEFAULT 'INR',
 bank_details JSONB DEFAULT '{}'::jsonb,
 is_active BOOLEAN DEFAULT TRUE,
 created_at TIMESTAMPTZ DEFAULT NOW(),
 updated_at TIMESTAMPTZ DEFAULT NOW(),
 CONSTRAINT pan_format CHECK (
 pan_number IS NULL OR pan_number ~ '^[A-Z]{5}[0-9]{4}[A-Z]{1}$'
 ),
 CONSTRAINT gstin_biz_format CHECK (
 gstin IS NULL OR gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$'
 )
);

DROP TRIGGER IF EXISTS set_businesses_updated_at ON businesses;
CREATE TRIGGER set_businesses_updated_at
 BEFORE UPDATE ON businesses
 FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ==============================================================================
-- CATEGORIES
-- ==============================================================================
CREATE TABLE IF NOT EXISTS categories (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
 parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
 name TEXT NOT NULL,
 slug TEXT NOT NULL,
 description TEXT,
 icon TEXT,
 color TEXT DEFAULT '#6B7280',
 type TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
 category_group TEXT CHECK (
 category_group IN (
 'office', 'travel', 'food', 'utilities',
 'marketing', 'salary', 'software', 'equipment',
 'professional', 'client_payment', 'other'
 )
 ),
 hsn_code TEXT,
 gst_rate NUMERIC(5, 2) DEFAULT 0,
 is_system_default BOOLEAN DEFAULT FALSE,
 is_active BOOLEAN DEFAULT TRUE,
 created_at TIMESTAMPTZ DEFAULT NOW(),
 CONSTRAINT unique_category_per_owner UNIQUE (owner_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_categories_owner_type ON categories(owner_id, type) WHERE is_active = TRUE;

-- ==============================================================================
-- RECEIPTS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS receipts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 business_id UUID REFERENCES businesses(id) ON DELETE SET NULL,
 original_image_url TEXT NOT NULL,
 original_filename TEXT,
 file_size_bytes INTEGER,
 mime_type TEXT DEFAULT 'image/jpeg',
 thumbnail_url TEXT,
 preprocessed_image_url TEXT,
 ai_confidence NUMERIC(3, 2),
 ai_model_version TEXT,
 ai_raw_response JSONB,
 processing_status TEXT DEFAULT 'pending' CHECK (
 processing_status IN ('pending', 'processing', 'completed', 'failed', 'review_required')
 ),
 processing_error TEXT,
 processed_at TIMESTAMPTZ,
 vendor_name TEXT,
 vendor_gstin TEXT,
 vendor_address TEXT,
 invoice_number TEXT,
 invoice_date DATE,
 due_date DATE,
 sub_total NUMERIC(12, 2),
 cgst_amount NUMERIC(12, 2),
 sgst_amount NUMERIC(12, 2),
 igst_amount NUMERIC(12, 2),
 cess_amount NUMERIC(12, 2) DEFAULT 0,
 discount_amount NUMERIC(12, 2) DEFAULT 0,
 total_amount NUMERIC(12, 2),
 currency TEXT DEFAULT 'INR',
 line_items JSONB DEFAULT '[]'::jsonb,
 category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
 suggested_category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
 linked_invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
 linked_expense_id UUID REFERENCES expenses(id) ON DELETE SET NULL,
 review_status TEXT DEFAULT 'auto' CHECK (
 review_status IN ('auto', 'pending_review', 'approved', 'edited', 'rejected')
 ),
 reviewed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
 reviewed_at TIMESTAMPTZ,
 tags TEXT[] DEFAULT '{}',
 user_notes TEXT,
 created_at TIMESTAMPTZ DEFAULT NOW(),
 updated_at TIMESTAMPTZ DEFAULT NOW()
);

DROP TRIGGER IF EXISTS set_receipts_updated_at ON receipts;
CREATE TRIGGER set_receipts_updated_at
 BEFORE UPDATE ON receipts
 FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ==============================================================================
-- INVOICES
-- ==============================================================================
CREATE TABLE IF NOT EXISTS invoices (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
 invoice_number TEXT NOT NULL,
 invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
 due_date DATE NOT NULL,
 client_name TEXT NOT NULL,
 client_email TEXT,
 client_phone TEXT,
 client_gstin TEXT,
 client_billing_address JSONB DEFAULT '{}'::jsonb,
 client_shipping_address JSONB DEFAULT '{}'::jsonb,
 place_of_supply TEXT NOT NULL,
 line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
 sub_total NUMERIC(12, 2) NOT NULL,
 cgst_amount NUMERIC(12, 2) DEFAULT 0,
 sgst_amount NUMERIC(12, 2) DEFAULT 0,
 igst_amount NUMERIC(12, 2) DEFAULT 0,
 cess_amount NUMERIC(12, 2) DEFAULT 0,
 discount_amount NUMERIC(12, 2) DEFAULT 0,
 round_off NUMERIC(10, 2) DEFAULT 0,
 grand_total NUMERIC(12, 2) NOT NULL,
 reverse_charge BOOLEAN DEFAULT FALSE,
 notes TEXT,
 terms_and_conditions TEXT,
 pdf_url TEXT,
 status TEXT DEFAULT 'draft' CHECK (
 status IN ('draft', 'sent', 'viewed', 'partial', 'paid', 'overdue', 'cancelled', 'void')
 ),
 viewed_at TIMESTAMPTZ,
 sent_at TIMESTAMPTZ,
 source_type TEXT DEFAULT 'manual' CHECK (
 source_type IN ('manual', 'receipt_scan', 'import', 'api')
 ),
 source_receipt_id UUID REFERENCES receipts(id) ON DELETE SET NULL,
 created_at TIMESTAMPTZ DEFAULT NOW(),
 updated_at TIMESTAMPTZ DEFAULT NOW(),
 CONSTRAINT unique_invoice_number_per_business UNIQUE (business_id, invoice_number)
);

DROP TRIGGER IF EXISTS set_invoices_updated_at ON invoices;
CREATE TRIGGER set_invoices_updated_at
 BEFORE UPDATE ON invoices
 FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ==============================================================================
-- EXPENSES
-- ==============================================================================
CREATE TABLE IF NOT EXISTS expenses (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
 description TEXT NOT NULL,
 category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
 vendor_name TEXT,
 vendor_gstin TEXT,
 amount NUMERIC(12, 2) NOT NULL,
 currency TEXT DEFAULT 'INR',
 gst_applicable BOOLEAN DEFAULT TRUE,
 gst_rate NUMERIC(5, 2) DEFAULT 0,
 cgst_amount NUMERIC(12, 2) DEFAULT 0,
 sgst_amount NUMERIC(12, 2) DEFAULT 0,
 igst_amount NUMERIC(12, 2) DEFAULT 0,
 hsn_code TEXT,
 expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
 payment_date DATE,
 payment_method TEXT CHECK (
 payment_method IN ('cash', 'upi', 'bank_transfer', 'cheque', 'card', 'wallet', 'other')
 ),
 receipt_id UUID REFERENCES receipts(id) ON DELETE SET NULL,
 tds_deducted NUMERIC(12, 2) DEFAULT 0,
 source_type TEXT DEFAULT 'manual' CHECK (
 source_type IN ('manual', 'receipt_scan', 'import', 'api')
 ),
 notes TEXT,
 tags TEXT[] DEFAULT '{}',
 attachment_urls TEXT[] DEFAULT '{}',
 deleted_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ DEFAULT NOW(),
 updated_at TIMESTAMPTZ DEFAULT NOW(),
 CONSTRAINT expense_amount_positive CHECK (amount > 0)
);

CREATE INDEX IF NOT EXISTS idx_expenses_user_business_date ON expenses(user_id, business_id, expense_date DESC) WHERE deleted_at IS NULL;

-- ==============================================================================
-- PAYMENTS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS payments (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
 invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
 amount NUMERIC(12, 2) NOT NULL,
 currency TEXT DEFAULT 'INR',
 payment_method TEXT NOT NULL CHECK (
 payment_method IN ('cash', 'upi', 'bank_transfer', 'cheque', 'card', 'wallet', 'other')
 ),
 reference_number TEXT,
 payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
 bank_name TEXT,
 account_last_four TEXT,
 tds_deducted NUMERIC(12, 2) DEFAULT 0,
 notes TEXT,
 attachment_urls TEXT[] DEFAULT '{}',
 status TEXT DEFAULT 'completed' CHECK (
 status IN ('pending', 'completed', 'failed', 'refunded')
 ),
 recorded_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
 created_at TIMESTAMPTZ DEFAULT NOW(),
 updated_at TIMESTAMPTZ DEFAULT NOW(),
 CONSTRAINT payment_amount_positive CHECK (amount > 0),
 CONSTRAINT unique_payment_reference UNIQUE (invoice_id, reference_number, amount)
);

CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_user_business_date ON payments(user_id, business_id, payment_date DESC);

DROP TRIGGER IF EXISTS trg_update_invoice_payment_status ON payments;
CREATE TRIGGER trg_update_invoice_payment_status
 AFTER INSERT OR UPDATE OF amount, status ON payments
 FOR EACH ROW
 WHEN (NEW.invoice_id IS NOT NULL)
 EXECUTE FUNCTION update_invoice_payment_status();

-- ==============================================================================
-- REMINDERS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS reminders (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
 recipient_email TEXT NOT NULL,
 recipient_name TEXT,
 reminder_type TEXT NOT NULL CHECK (
 reminder_type IN ('before_due', 'on_due', 'after_due_1', 'after_due_7', 'after_due_15', 'custom')
 ),
 scheduled_at TIMESTAMPTZ NOT NULL,
 status TEXT DEFAULT 'scheduled' CHECK (
 status IN ('scheduled', 'sent', 'failed', 'cancelled')
 ),
 sent_at TIMESTAMPTZ,
 failed_reason TEXT,
 email_message_id TEXT,
 email_opened BOOLEAN DEFAULT FALSE,
 email_clicked BOOLEAN DEFAULT FALSE,
 template_id TEXT DEFAULT 'standard_reminder',
 created_at TIMESTAMPTZ DEFAULT NOW(),
 updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reminders_scheduled ON reminders(scheduled_at) WHERE status = 'scheduled';

-- ==============================================================================
-- GST RETURNS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS gst_returns (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
 financial_year TEXT NOT NULL,
 quarter TEXT NOT NULL CHECK (quarter IN ('Q1', 'Q2', 'Q3', 'Q4')),
 quarter_start_date DATE NOT NULL,
 quarter_end_date DATE NOT NULL,
 total_taxable_value NUMERIC(15, 2) DEFAULT 0,
 total_cgst NUMERIC(12, 2) DEFAULT 0,
 total_sgst NUMERIC(12, 2) DEFAULT 0,
 total_igst NUMERIC(12, 2) DEFAULT 0,
 total_cess NUMERIC(12, 2) DEFAULT 0,
 input_cgst NUMERIC(12, 2) DEFAULT 0,
 input_sgst NUMERIC(12, 2) DEFAULT 0,
 input_igst NUMERIC(12, 2) DEFAULT 0,
 input_cess NUMERIC(12, 2) DEFAULT 0,
 net_cgst NUMERIC(12, 2) GENERATED ALWAYS AS (total_cgst - input_cgst) STORED,
 net_sgst NUMERIC(12, 2) GENERATED ALWAYS AS (total_sgst - input_sgst) STORED,
 net_igst NUMERIC(12, 2) GENERATED ALWAYS AS (total_igst - input_igst) STORED,
 gstr3b_total_liability NUMERIC(12, 2) GENERATED ALWAYS AS (
 (total_cgst - input_cgst) + (total_sgst - input_sgst) + (total_igst - input_igst)
 ) STORED,
 b2b_invoice_count INTEGER DEFAULT 0,
 hsn_summary JSONB DEFAULT '[]'::jsonb,
 filing_status TEXT DEFAULT 'draft' CHECK (
 filing_status IN ('draft', 'ready_to_file', 'filed', 'amended')
 ),
 filed_at TIMESTAMPTZ,
 acknowledgment_number TEXT,
 created_at TIMESTAMPTZ DEFAULT NOW(),
 updated_at TIMESTAMPTZ DEFAULT NOW(),
 CONSTRAINT unique_gst_period UNIQUE (business_id, financial_year, quarter)
);

-- ==============================================================================
-- BUSINESS_MEMBERS (team/multi-user)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS business_members (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
 user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 role TEXT DEFAULT 'member' CHECK (
 role IN ('owner', 'admin', 'accountant', 'member', 'viewer')
 ),
 status TEXT DEFAULT 'pending' CHECK (
 status IN ('pending', 'active', 'inactive')
 ),
 invited_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
 invited_at TIMESTAMPTZ DEFAULT NOW(),
 accepted_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ DEFAULT NOW(),
 CONSTRAINT unique_business_member UNIQUE (business_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_business_members_business ON business_members(business_id, status);

-- ==============================================================================
-- AUDIT LOGS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS audit_logs (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
 table_name TEXT NOT NULL,
 record_id UUID NOT NULL,
 operation TEXT NOT NULL CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE')),
 old_values JSONB,
 new_values JSONB,
 ip_address INET,
 user_agent TEXT,
 created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_table ON audit_logs(user_id, table_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_record ON audit_logs(table_name, record_id, created_at DESC);

-- ==============================================================================
-- AI JOBS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS ai_jobs (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
 receipt_id UUID REFERENCES receipts(id) ON DELETE CASCADE,
 job_type TEXT NOT NULL CHECK (
 job_type IN ('receipt_extraction', 'categorization', 'gst_prediction', 'anomaly_detection')
 ),
 status TEXT DEFAULT 'queued' CHECK (
 status IN ('queued', 'processing', 'completed', 'failed', 'retrying')
 ),
 model_used TEXT,
 prompt_tokens INTEGER,
 completion_tokens INTEGER,
 total_cost_usd NUMERIC(10, 4),
 latency_ms INTEGER,
 result JSONB,
 error TEXT,
 retry_count INTEGER DEFAULT 0,
 max_retries INTEGER DEFAULT 3,
 created_at TIMESTAMPTZ DEFAULT NOW(),
 started_at TIMESTAMPTZ,
 completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ai_jobs_receipt ON ai_jobs(receipt_id);
CREATE INDEX IF NOT EXISTS idx_ai_jobs_user_status ON ai_jobs(user_id, status, created_at DESC);

-- ==============================================================================
-- ADDITIONAL INDEXES
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_receipts_user_biz_date ON receipts(user_id, business_id, created_at DESC) WHERE processing_status = 'completed';
CREATE INDEX IF NOT EXISTS idx_invoices_user_status_date ON invoices(user_id, status, due_date) WHERE status NOT IN ('void', 'cancelled');
CREATE INDEX IF NOT EXISTS idx_expenses_user_category_date ON expenses(user_id, category_id, expense_date DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_payments_invoice_status ON payments(invoice_id, status, payment_date);
CREATE INDEX IF NOT EXISTS idx_ai_jobs_queued ON ai_jobs(status, created_at) WHERE status IN ('queued', 'retrying');
CREATE INDEX IF NOT EXISTS idx_receipts_vendor_fts ON receipts USING GIN (to_tsvector('english', COALESCE(vendor_name, '')));
CREATE INDEX IF NOT EXISTS idx_invoices_client_fts ON invoices USING GIN (to_tsvector('english', COALESCE(client_name, '')));

-- ==============================================================================
-- ROW LEVEL SECURITY
-- ==============================================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE gst_returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_jobs ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "Users view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Service role full access" ON profiles FOR ALL USING (auth.role() = 'service_role');

-- BUSINESSES
CREATE POLICY "Users view own businesses" ON businesses FOR SELECT USING (
 auth.uid() = owner_id
 OR EXISTS (
 SELECT 1 FROM business_members bm
 WHERE bm.business_id = businesses.id AND bm.user_id = auth.uid() AND bm.status = 'active'
 )
);
CREATE POLICY "Users insert own businesses" ON businesses FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Users update own businesses" ON businesses FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Users delete own businesses" ON businesses FOR DELETE USING (auth.uid() = owner_id);

-- CATEGORIES
CREATE POLICY "Anyone view active categories" ON categories FOR SELECT USING (
 is_system_default = TRUE OR owner_id = auth.uid()
);
CREATE POLICY "Users create categories" ON categories FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Users update own categories" ON categories FOR UPDATE USING (auth.uid() = owner_id AND is_system_default = FALSE);
CREATE POLICY "Users delete own categories" ON categories FOR DELETE USING (auth.uid() = owner_id AND is_system_default = FALSE);

-- RECEIPTS
CREATE POLICY "Users manage own receipts" ON receipts FOR ALL USING (
 user_id = auth.uid()
 OR EXISTS (
 SELECT 1 FROM business_members bm
 WHERE bm.business_id = receipts.business_id AND bm.user_id = auth.uid() AND bm.status = 'active'
 )
);

-- INVOICES
CREATE POLICY "Users manage own invoices" ON invoices FOR ALL USING (
 user_id = auth.uid()
 OR EXISTS (
 SELECT 1 FROM business_members bm
 WHERE bm.business_id = invoices.business_id AND bm.user_id = auth.uid() AND bm.status = 'active'
 )
);

-- EXPENSES
CREATE POLICY "Users manage own expenses" ON expenses FOR ALL USING (
 user_id = auth.uid()
 OR EXISTS (
 SELECT 1 FROM business_members bm
 WHERE bm.business_id = expenses.business_id AND bm.user_id = auth.uid() AND bm.status = 'active'
 )
);

-- PAYMENTS
CREATE POLICY "Users manage own payments" ON payments FOR ALL USING (
 user_id = auth.uid()
 OR EXISTS (
 SELECT 1 FROM business_members bm
 WHERE bm.business_id = payments.business_id AND bm.user_id = auth.uid() AND bm.status = 'active'
 )
);

-- REMINDERS
CREATE POLICY "Users manage own reminders" ON reminders FOR ALL USING (user_id = auth.uid());

-- GST RETURNS
CREATE POLICY "Users manage own gst returns" ON gst_returns FOR ALL USING (
 user_id = auth.uid()
 OR EXISTS (
 SELECT 1 FROM business_members bm
 WHERE bm.business_id = gst_returns.business_id AND bm.user_id = auth.uid() AND bm.status = 'active'
 )
);

-- AUDIT LOGS
CREATE POLICY "Users view own audit logs" ON audit_logs FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Service inserts audit logs" ON audit_logs FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- AI JOBS
CREATE POLICY "Users view own ai jobs" ON ai_jobs FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Service manages ai jobs" ON ai_jobs FOR ALL USING (auth.role() = 'service_role');

-- ==============================================================================
-- AUDIT TRIGGERS
-- ==============================================================================
DROP TRIGGER IF EXISTS audit_receipts ON receipts;
CREATE TRIGGER audit_receipts AFTER INSERT OR UPDATE OR DELETE ON receipts FOR EACH ROW EXECUTE FUNCTION log_audit();

DROP TRIGGER IF EXISTS audit_invoices ON invoices;
CREATE TRIGGER audit_invoices AFTER INSERT OR UPDATE OR DELETE ON invoices FOR EACH ROW EXECUTE FUNCTION log_audit();

DROP TRIGGER IF EXISTS audit_expenses ON expenses;
CREATE TRIGGER audit_expenses AFTER INSERT OR UPDATE OR DELETE ON expenses FOR EACH ROW EXECUTE FUNCTION log_audit();

DROP TRIGGER IF EXISTS audit_payments ON payments;
CREATE TRIGGER audit_payments AFTER INSERT OR UPDATE OR DELETE ON payments FOR EACH ROW EXECUTE FUNCTION log_audit();
