# Product Requirements Document (PRD)
## Khatabook AI — AI-Powered Invoice & Receipt Scanner for Indian Freelancers & Small Businesses

| Field | Detail |
|---|---|
| **Document Owner** | Product Team |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-09-06 |
| **Target Release** | Q4 2026 |

---

## Table of Contents

1. [Product Vision & Mission](#1-product-vision--mission)
2. [Target Users](#2-target-users)
3. [Problem Statement](#3-problem-statement)
4. [Core Features](#4-core-features)
5. [User Stories](#5-user-stories)
6. [Feature Prioritization](#6-feature-prioritization)
7. [Success Metrics](#7-success-metrics)
8. [Competitive Analysis](#8-competitive-analysis)
9. [Monetization Strategy](#9-monetization-strategy)
10. [Launch Roadmap](#10-launch-roadmap)
11. [Risk Assessment](#11-risk-assessment)
12. [Appendix: User Personas](#12-appendix-user-personas)

---

## 1. Product Vision & Mission

### Vision
To become the most trusted financial companion for every freelancer and small business owner in India — turning the chaos of receipts, UPI transactions, and GST filings into clarity with a single photo.

### Mission
Khatabook AI leverages computer vision and natural language processing to automatically digitize invoices, categorize expenses, and generate GST-ready reports — all accessible via a simple mobile-first experience in Hindi and English.

### Core Value Propositions
1. **Scan & Forget** — Point the camera at any receipt or invoice; structured data appears in seconds.
2. **UPI-Aware** — Reads SMS/Google Pay/PhonePe alerts to auto-categorize every transaction.
3. **GST-Ready** — Generates GSTR-1 / GSTR-3B summaries at the press of a button.
4. **Language-First** — Full Hindi + English interface from day one.
5. **Freelancer-Friendly** — Built for the 80M+ freelancers and micro-enterprises who currently rely on notebooks and WhatsApp.

---

## 2. Target Users

### Primary Segments

| Segment | Description | Approx. Size in India |
|---|---|---|
| **Freelancers** | Designers, developers, writers, consultants working independently | ~15 million |
| **Small Shop Owners** | Kirana stores, salons, eateries handling cash + UPI daily | ~40 million |
| **Micro-Service Providers** | Plumbers, electricians, tutors, delivery partners | ~25 million |

### Key User Characteristics
- **Tech comfort**: Moderate — comfortable with WhatsApp, UPI apps, basic smartphone usage.
- **Language preference**: Hindi (60-70%), English (30-40%), regional languages (future).
- **Device**: Primarily Android (80%+), budget-to-mid-range phones (3–6 GB RAM).
- **Pain point severity**: High — 68% of surveyed micro-businesses struggle with GST filing (NielsenIQ, 2025).

---

## 3. Problem Statement

### 3.1 The Receipt & Invoice Problem
Small business owners and freelancers accumulate dozens of paper and digital receipts every week. Manually entering this data into spreadsheets or accounting tools takes 3–5 hours per week on average — time that could be spent on revenue-generating work. Worse, data entry errors in GST filings lead to mismatches and potential penalties.

### 3.2 The UPI Transaction Problem
India processes over 14 billion UPI transactions per month (NPCI, 2026). While UPI provides a digital trail, that trail lives scattered across SMS, GPay, PhonePe, and bank apps. There is no unified view of income vs. expenses, making it nearly impossible to answer "how much did I earn this month?" without manually cross-referencing multiple apps.

### 3.3 The GST Filing Problem
Micro-businesses with turnover above ₹20 lakh (₹40 lakh for goods) must file GST returns quarterly. Most rely on chartered accountants or third-party filing services, costing ₹1,000–₹3,000 per quarter per business. The data preparation step alone takes 6–8 hours of back-and-forth between the business owner and their accountant.

### 3.4 The Expense Tracking Problem
Without a structured system, freelancers and shop owners cannot answer simple questions like:
- "What did I spend on supplies last quarter?"
- "Which client project was most profitable?"
- "Am I spending too much on utilities?"

This lack of visibility leads to poor pricing decisions and cash-flow surprises.

### 3.5 The Language Barrier
Most accounting tools are built in English with complex jargon. Hindi-speaking users find them intimidating, leading to low adoption of even free tools.

---

## 4. Core Features

### 4.1 AI Receipt / Invoice Scanner
**What it does**: Users take a photo of a printed receipt, handwritten bill, or digital invoice. The app uses an on-device OCR + cloud NLP pipeline to extract:
- Vendor name & address
- Invoice/receipt number
- Date
- Line items (description, quantity, unit price)
- Subtotal, tax (CGST/SGST/IGST), total
- Payment method

**How it works**:
1. User taps "Scan Receipt" and grants camera permission.
2. App auto-captures document boundaries (edge detection).
3. OCR extracts raw text (Tesseract / Google ML Kit on-device first pass).
4. Cloud LLM (fine-tuned on Indian invoice formats) structures the data.
5. User reviews and confirms/corrects extracted fields.
6. Data is saved to the transaction ledger.

**Accuracy target**: ≥92% field-level accuracy on printed invoices within 3 months of launch.

### 4.2 UPI Transaction Auto-Categorization
**What it does**: With explicit user permission, the app reads UPI SMS alerts and Google Pay/PhonePe notification data to:
- Auto-log incoming and outgoing transactions.
- Match transactions to vendors/expense categories.
- Flag duplicates.

**Privacy**: All SMS parsing happens on-device. No raw SMS content is sent to servers. Only parsed transaction metadata (amount, merchant, date) is synced to the cloud for the user's account.

**Categories supported** (at launch):
- Inventory / Stock Purchase
- Rent / Utilities
- Travel
- Supplies
- Marketing
- Salary / Contractor Payments
- Personal (user-flagged)

### 4.3 GST-Ready Reports & Filing Assistance
**Reports generated** (one-tap export to PDF/Excel):
- **GSTR-1 Summary**: Outward supplies broken down by HSN/SAC code.
- **GSTR-3B Summary**: Input tax credit (ITC) claims, tax liability summary.
- **Purchase Register**: All purchase invoices with tax details.
- **Sales Register**: All sales invoices with tax details.
- **Monthly/Quarterly P&L**: Revenue, COGS, operating expenses.

**Filing Assistance** (Phase 2):
- Pre-filled JSON in GSTN portal format.
- Integrated GSTIN validation.
- Error-check before submission (mismatch alerts).

### 4.4 Expense Tracking Dashboard
**Visual dashboard showing**:
- Monthly spend by category (pie chart).
- Revenue vs. expense trend (line chart).
- Top 10 vendors by spend.
- Upcoming due payments (from invoices scanned).
- Cash flow projection for next 30 days.

**Filters**: Date range, category, payment method, vendor.

### 4.5 Payment Reminders
- Auto-detects due dates from scanned invoices.
- Sends push notifications (and optional WhatsApp reminders via Business API) 3 days and 1 day before due date.
- Marks invoices as paid when a matching UPI transaction is detected.

### 4.6 Hindi + English Support
- Full UI in Hindi (Devanagari) and English, with a toggle in settings.
- Onboarding flow, help center, and tooltips available in both languages.
- Voice input support (speak to add expense) in Hindi and English.

### 4.7 Offline Mode
- All scanning, data entry, and viewing works without internet.
- Data syncs to cloud when connectivity resumes.
- Critical for shop owners in areas with spotty connectivity.

### 4.8 Data Export & Backup
- Export all data as CSV, Excel, or PDF.
- Auto-backup to cloud storage (Google Drive/Dropbox integration — Phase 2).
- Ability to share accountant access (read-only) for filing support.

---

## 5. User Stories

### Epic: Onboarding

**US-01**: As a **new freelancer**, I want to sign up using my phone number (OTP verification) so that I can quickly create an account without remembering a password.
> **Acceptance Criteria**: OTP delivered within 30 seconds; account created in ≤2 steps; no mandatory fields beyond name and business type.

**US-02**: As a **Hindi-speaking shop owner**, I want the app to default to Hindi language so that I can understand every screen without struggling with English.
> **Acceptance Criteria**: Language auto-detected based on phone locale; manual toggle available in settings; 100% of UI strings translated.

**US-03**: As a **first-time user**, I want a 60-second interactive tutorial so that I understand how to scan my first receipt.
> **Acceptance Criteria**: Tutorial appears only on first launch; can be skipped; covers scan → review → save flow.

---

### Epic: Receipt Scanning

**US-04**: As a **kirana store owner**, I want to take a photo of a supplier's invoice and have the app automatically extract all line items and tax amounts so that I don't have to type anything manually.
> **Acceptance Criteria**: Supports printed invoices, thermal receipts, and handwritten bills; extraction completes within 5 seconds; user can edit any field before saving.

**US-05**: As a **consultant**, I want to scan a client invoice I received via WhatsApp so that I can log it as income and track which client it came from.
> **Acceptance Criteria**: User can import images from gallery; app identifies invoice as income (not expense); allows linking to a client profile.

**US-06**: As a **frequent scanner**, I want batch scanning (scan 5+ receipts in one session) so that I can process my weekly receipts in one go.
> **Acceptance Criteria**: Queue-based scanning; app processes each receipt sequentially; shows progress bar; allows review of all before bulk save.

---

### Epic: UPI Tracking

**US-07**: As a **UPI-heavy user**, I want the app to read my UPI SMS alerts (with my permission) and auto-log every transaction so that I have a complete transaction history without manual entry.
> **Acceptance Criteria**: On-device SMS parsing only; user explicitly enables permission; unrecognized transactions flagged for review; duplicate detection enabled.

**US-08**: As a **shop owner**, I want the app to match incoming UPI payments against outstanding invoices so that I can mark them as paid automatically.
> **Acceptance Criteria**: Matching based on amount + vendor name + date (±2 days); user approves match; invoice status updated to "Paid"; unmatched payments create a suggestion.

**US-09**: As a **user who values privacy**, I want to be able to grant SMS access temporarily (session-only) rather than permanently so that I feel safe sharing my data.
> **Acceptance Criteria**: Temporary permission mode available; revocable from Android settings; app clearly explains what data is accessed and why.

---

### Epic: GST & Reporting

**US-10**: As a **GST-registered business owner**, I want to generate a GSTR-1 summary for the quarter with one tap so that I can share it with my CA without spending hours on Excel.
> **Acceptance Criteria**: Report generated in <10 seconds; downloadable as PDF and Excel; includes all outward supplies with HSN/SAC codes; date-range selectable.

**US-11**: As a **freelancer claiming input tax credit**, I want to see my total eligible ITC for the quarter so that I don't leave money on the table during filing.
> **Acceptance Criteria**: ITC calculated from all purchase invoices with valid GSTIN; flagged if vendor GSTIN is missing; breakdown by tax slab (5%, 12%, 18%, 28%).

**US-12**: As a **business owner**, I want a monthly P&L summary in both Hindi and English so that I can understand my financial health without needing an accountant.
> **Acceptance Criteria**: Plain-language summary ("aapne is mahine ₹45,000 kamaaye aur ₹28,000 kharch kiye"); downloadable; visual charts included.

---

### Epic: Dashboard & Reminders

**US-13**: As a **busy freelancer**, I want to receive a reminder 3 days before a client invoice is due so that I can follow up and get paid on time.
> **Acceptance Criteria**: Reminder triggered at T-3 and T-1 days; customizable notification sound; option to snooze; integrates with due dates from scanned invoices.

**US-14**: As a **shop owner**, I want to see a dashboard that shows my daily/weekly/monthly sales and expenses at a glance so that I can make quick business decisions.
> **Acceptance Criteria**: Dashboard loads in <3 seconds; shows current month's key metrics; drill-down to transaction list from any chart.

**US-15**: As a **user on a budget phone**, I want the app to work smoothly offline so that I can scan receipts even when I have no data connection in my shop.
> **Acceptance Criteria**: Full CRUD on receipts offline; syncs when online; queue size indicator shown; no crash on repeated offline scans.

---

### Epic: Accountant Sharing

**US-16**: As a **business owner with a CA**, I want to share my expense data with my accountant (read-only) so that they can prepare my GST returns without calling me for every number.
> **Acceptance Criteria**: One-time link generation; accountant accesses via web portal; read-only; revocable access; activity log visible to owner.

---

### Epic: Voice & Accessibility

**US-17**: As a **user who cannot type easily**, I want to add an expense by speaking in Hindi ("Maine aaj ₹500 par sabzi khareedi") so that I can log expenses hands-free.
> **Acceptance Criteria**: Hindi and English voice input supported; app parses amount, category, and description from speech; user confirms before saving.

---

### Epic: Multi-Business

**US-18**: As a **user running two businesses**, I want to maintain separate books for each business within the same account so that my finances don't get mixed up.
> **Acceptance Criteria**: Up to 3 businesses on free plan; unlimited on Pro; separate ledgers, reports, and dashboards per business; easy toggle between businesses.

---

### Epic: Data Portability

**US-19**: As a **long-time user**, I want to export all my data at any time so that I am not locked into the platform.
> **Acceptance Criteria**: One-tap export as CSV (transactions), PDF (reports), and JSON (full backup); export available in free and paid plans.

---

### Epic: Notifications & Insights

**US-20**: As a **new user**, I want a weekly financial summary notification so that I stay informed about my spending trends even if I don't open the app every day.
> **Acceptance Criteria**: Sent every Monday; covers last week's income, expenses, and top spending category; personalized tip included; opt-out available.

---

## 6. Feature Prioritization

### Legend
- **P0 — Must-Have**: Core to MVP; blocking without it.
- **P1 — Should-Have**: Important for user delight and retention; can follow shortly after MVP.
- **P2 — Nice-to-Have**: Differentiators; planned for Phase 2 or 3.

### Feature Matrix

| Feature | Priority | Phase |
|---|---|---|
| AI Receipt/Invoice Scanning (photo → structured data) | **P0** | MVP |
| Manual expense entry (fallback if scan fails) | **P0** | MVP |
| UPI SMS parsing & auto-categorization | **P0** | MVP |
| Expense dashboard (basic charts) | **P0** | MVP |
| GST-ready reports (GSTR-1, GSTR-3B summary, P&L) | **P0** | MVP |
| Hindi + English language support | **P0** | MVP |
| OTP-based authentication | **P0** | MVP |
| Offline mode (scan & view without internet) | **P0** | MVP |
| Payment reminders (push notifications) | **P0** | MVP |
| Basic HSN/SAC code library | **P1** | Phase 2 |
| GSTN portal JSON export (pre-filled returns) | **P1** | Phase 2 |
| Accountant read-only sharing | **P1** | Phase 2 |
| Google Pay / PhonePe notification parsing | **P1** | Phase 2 |
| Voice input (Hindi + English) | **P1** | Phase 2 |
| WhatsApp Business reminder integration | **P1** | Phase 2 |
| Multi-business management | **P1** | Phase 2 |
| Advanced analytics (profit margins, cash-flow forecast) | **P1** | Phase 2 |
| Bank statement import (via email/PDF parser) | **P1** | Phase 2 |
| Regional language support (Tamil, Telugu, Marathi, Bengali) | **P2** | Phase 3 |
| AI-powered spending insights & suggestions | **P2** | Phase 3 |
| Inventory management module | **P2** | Phase 3 |
| Invoicing (create & send invoices to clients) | **P2** | Phase 3 |
| Marketplace integrations (Amazon/Flipkart seller reports) | **P2** | Phase 3 |
| Team collaboration (multiple users per business) | **P2** | Phase 3 |
| Credit line / working capital offers (partner integrations) | **P2** | Phase 3 |

---

## 7. Success Metrics

### 7.1 North Star Metric
**Monthly Active Users (MAUs) who scan at least one receipt per week.**

This metric captures both engagement and product value — scanning is the core action, and weekly cadence indicates habit formation.

### 7.2 Key Performance Indicators (KPIs)

| Metric | 3-Month Target | 6-Month Target | 12-Month Target |
|---|---|---|---|
| **Total Downloads** | 50,000 | 200,000 | 1,000,000 |
| **Monthly Active Users (MAU)** | 15,000 | 75,000 | 400,000 |
| **Weekly Active Users (WAU) / MAU** | ≥45% | ≥50% | ≥55% |
| **Free → Pro Conversion Rate** | 5% | 8% | 12% |
| **Free → Business Conversion Rate** | 1% | 2% | 4% |
| **MRR (Monthly Recurring Revenue)** | ₹1 lakh | ₹10 lakh | ₹75 lakh |
| **User Retention (Day 30)** | ≥35% | ≥40% | ≥45% |
| **User Retention (Day 90)** | ≥20% | ≥25% | ≥30% |
| **Scans per Active User / Week** | ≥3 | ≥4 | ≥5 |
| **NPS (Net Promoter Score)** | ≥40 | ≥50 | ≥60 |
| **App Store Rating** | ≥4.3 | ≥4.4 | ≥4.5 |
| **Average Session Duration** | ≥4 min | ≥5 min | ≥6 min |
| **GST Report Generation Rate** | ≥60% of GST users generate ≥1 report/quarter | ≥70% | ≥75% |

### 7.3 Business Metrics
| Metric | Target |
|---|---|
| **CAC (Customer Acquisition Cost)** | ≤₹50 per free user |
| **LTV (Lifetime Value)** | ≥₹1,500 per user (2-year horizon) |
| **LTV:CAC Ratio** | ≥30:1 |
| **Blended ARPU** | ₹180/month (mix of free + paid) at 12 months |

---

## 8. Competitive Analysis

### 8.1 Competitor Landscape

| Competitor | Type | Strengths | Weaknesses | How Khatabook AI Differs |
|---|---|---|---|---|
| **Khatabook App** | Digital ledger (Khata) | Huge user base (10M+); simple interface; well-known brand; WhatsApp-style UX | No OCR/scanning; no AI; basic reports only; no GST automation; limited to Hindi/Bengali | AI-powered scanning, UPI auto-categorization, GST-ready reports, smarter UX |
| **Zoho Books** | Full accounting suite | Powerful features; GST filing integration; multi-currency; large enterprise customer base | Overwhelming for micro-businesses; English-only (mostly); steep learning curve; expensive for freelancers (₹249/month min) | Designed for micro-businesses; Hindi-first; simpler UX; lower price point (₹149 Pro) |
| **Vyapar** | Desktop/mobile accounting | Desktop-heavy; GST ready; inventory management; popular in tier-2/3 cities | Clunky mobile experience; no AI scanning; Windows-first; poor OCR; no voice input | Mobile-first; AI scanning; voice input; modern UX; on-device privacy |
| **ClearTax GST** | GST filing focused | Excellent GST engine; trusted by CAs; filing directly on portal | No receipt scanning; no expense tracking beyond GST; not freelancer-friendly | End-to-end: scan → track → report → file |
| **Expensify** (global) | Expense management | Best-in-class OCR; global | No India-specific features (GST, HSN/SAC, UPI); expensive in INR; no Hindi | Built for India; GST-native; UPI-aware; affordable INR pricing |

### 8.2 Competitive Positioning Summary

**Khatabook AI occupies a unique quadrant**: AI-first, mobile-native, India-specific, and affordable — the intersection that no current player fully covers.

| | Low AI | High AI |
|---|---|---|
| **India-specific** | Khatabook, Vyapar, ClearTax | **Khatabook AI** |
| **Global** | Expensify, Xero | QuickBooks AI |

---

## 9. Monetization Strategy

### 9.1 Pricing Tiers

#### Free Plan (₹0/month)
| Feature | Limit |
|---|---|
| Scans per month | 20 |
| Businesses | 1 |
| UPI tracking | ✅ SMS-based |
| Reports | GST summaries (watermarked PDF) |
| Storage | 30-day history |
| Support | Community forum |

#### Pro Plan (₹149/month)
| Feature | Limit |
|---|---|
| Scans per month | Unlimited |
| Businesses | 3 |
| UPI tracking | ✅ SMS + GPay/PhonePe notifications |
| Reports | All reports, unwatermarked PDF/Excel export |
| Storage | Unlimited history |
| Reminders | Push + WhatsApp |
| Support | In-app chat (business hours) |
| Voice input | ✅ |
| Accountant sharing | ✅ |
| **Target users** | Serious freelancers, single-shop owners |

#### Business Plan (₹499/month)
| Feature | Limit |
|---|---|
| Scans per month | Unlimited |
| Businesses | Unlimited |
| UPI tracking | ✅ All sources + bank statement import |
| Reports | All reports + custom report builder |
| Storage | Unlimited + Google Drive backup |
| Reminders | Push + WhatsApp + SMS to clients |
| Support | Priority chat + phone support |
| Voice input | ✅ |
| Accountant sharing | ✅ Unlimited seats |
| Inventory module | ✅ (Phase 3) |
| Custom branding | ✅ White-label invoices |
| **Target users** | MSMEs with employees, multi-location shops |

### 9.2 Annual Discount
- **Pro Annual**: ₹1,499/year (save 16% vs. monthly)
- **Business Annual**: ₹4,999/year (save 16% vs. monthly)

### 9.3 Alternative Revenue Streams (Future)
| Stream | Estimated Revenue | Timeline |
|---|---|---|
| **CA referral commissions** | ₹200–₹500 per referred CA client | Phase 3 |
| **Embedded lending** (working capital loans via partner NBFCs) | 2–4% origination fee | Phase 3 |
| **Premium HSN/SAC database subscription** | ₹99/month add-on | Phase 3 |
| **White-label for CA firms** | Custom pricing | Phase 3 |

### 9.4 Pricing Psychology
- **Free tier is generous** (20 scans) — enough for light users to form a habit.
- **Pro at ₹149** is below the cost of a monthly chai for most small business owners, making the conversion decision easy.
- **Business at ₹499** targets MSMEs where the ROI of saved accountant hours far exceeds the cost.

---

## 10. Launch Roadmap

### Phase 1: MVP (Weeks 1–4 of Development)

**Goal**: Launch a functional, stable product with the 5 core features that solve the most acute pain points.

| Week | Deliverable |
|---|---|
| **Week 1** | Project setup, CI/CD, design system, auth (OTP), basic onboarding (Hindi + English) |
| **Week 2** | Camera + OCR pipeline (on-device + cloud), receipt CRUD, manual entry fallback |
| **Week 3** | UPI SMS parsing (on-device), auto-categorization engine, basic expense dashboard |
| **Week 4** | GST report generation (PDF), payment reminders, offline mode, internal QA, TestFlight/Internal Testing |

**Launch Criteria**:
- ≥85% scan accuracy on 50 test invoices.
- App size <80 MB.
- No critical bugs in P0 features.
- App Store + Google Play listings ready.
- 100 beta users onboarded and tested.

**Launch Channels**:
- Product Hunt launch.
- WhatsApp/Telegram freelancer communities.
- Instagram reels showing "scan receipt in 3 seconds".
- Partnerships with 2–3 CA firms for early referrals.

---

### Phase 2: Advanced Features (Months 2–4)

**Goal**: Increase retention, add monetization levers, and expand the feature set.

| Month | Deliverable |
|---|---|
| **Month 2** | GSTN JSON export; GPay/PhonePe notification parsing; accountant sharing; HSN/SAC code library |
| **Month 3** | Voice input (Hindi + English); WhatsApp Business reminders; advanced dashboard (cash-flow forecast); referral program |
| **Month 4** | Pro/Business plan launch on Play Store/App Store; payment gateway integration (Razorpay/UPI); in-app chat support |

**Key Milestones**:
- 1,000 paying customers.
- 4.3+ App Store rating.
- NPS ≥40.

---

### Phase 3: Scaling (Months 5–8)

**Goal**: Scale user acquisition, expand to new segments, and build defensibility.

| Month | Deliverable |
|---|---|
| **Month 5** | Regional language support (Tamil, Telugu, Marathi, Bengali) |
| **Month 6** | Inventory management module; multi-business advanced features; bank statement import |
| **Month 7** | AI spending insights; custom report builder; ClearTax/QuickBooks export integration |
| **Month 8** | Embedded lending pilot; CA partner dashboard; marketplace seller integrations (Amazon/Flipkart) |

**Key Milestones**:
- 100,000 MAUs.
- ₹10 lakh MRR.
- 10,000 paying customers.
- Expansion into 5+ regional languages.

---

### Long-Term Vision (Year 2+)
- Full invoicing module (create & send invoices).
- Team/collaboration features (multiple users per business).
- AI financial assistant (chat-based queries: "kitna profit hua is mahine?").
- Embedded insurance (shop insurance, equipment coverage).
- B2B marketplace (connect suppliers with shop owners).

---

## 11. Risk Assessment

### 11.1 Technical Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **OCR accuracy below expectations** on thermal receipts, handwritten bills, or low-quality photos | Medium | High | Hybrid on-device + cloud LLM approach; active-learning loop where user corrections improve the model; clear "Unable to scan? Enter manually" fallback |
| **SMS permission denial rate** — users reluctant to grant SMS access for privacy reasons | High | Medium | Transparent privacy messaging (on-device processing); temporary/session-only permission option; make manual entry robust enough that SMS is a bonus, not a requirement |
| **App size too large** for budget Android phones (target: 3–6 GB RAM) | Medium | High | Modular architecture; lazy-load heavy ML models; offer "Lite" APK for devices <4 GB RAM |
| **Cloud LLM latency** — slow extraction ruins the "magic moment" | Medium | Medium | On-device first pass (fast, rough); cloud refinement in background; aggressive caching for recurring vendors |
| **Offline sync conflicts** — data diverges when user edits offline on multiple devices | Low | Medium | Last-write-wins with timestamp; conflict resolution prompt on sync |

### 11.2 Market Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **Incumbent Khatabook adds AI scanning** before we reach scale | Medium | High | Build brand around "AI-first" positioning; move fast on G2/MSME communities; consider partnership with Khatabook if they lack in-house AI capability |
| **Zoho Books launches a "Lite" freemium tier at ₹0** | Low | Medium | Differentiate on Hindi UX and AI simplicity; Zoho targets SMBs, not micro-freelancers |
| **Users perceive the app as "too complex"** given their low accounting literacy | Medium | High | Heavy investment in UX simplicity; Hindi voice-first onboarding; default to minimal view with progressive disclosure |
| **Low willingness to pay** — Indian micro-businesses are price-sensitive | Medium | High | Generous free tier (20 scans) to prove value; ₹149 price point (below monthly chai cost); annual billing discount; freemium with clear upgrade triggers |

### 11.3 Regulatory & Compliance Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **GST rule changes** — HSN/SAC codes or return formats change | High | Medium | Subscribe to GSTN API updates; modularize report templates; partner with a CA firm for ongoing compliance review |
| **SMS access restrictions** — Android privacy changes (Scoped Storage, permissions policy) | Medium | High | Migrate to notification-listener API as backup; advocate for user-consented SMS parsing; build manual + email-forward parsing as alternatives |
| **Data privacy regulations** — DPDP Act enforcement | Medium | High | On-device processing wherever possible; clear privacy policy; no sale of user data; GDPR/DPDP-compliant data handling from day one |

### 11.4 Operational Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **Support volume exceeds capacity** at launch | Medium | Medium | Comprehensive FAQ and help center in Hindi + English; chatbot for Tier-1 queries; community forum; staggered rollout |
| **Server costs spiral** if cloud NLP costs are high per scan | Medium | Medium | On-device OCR first pass reduces cloud calls; caching for known vendors; negotiate volume pricing with cloud provider; monitor cost per scan weekly |
| **Key person dependency** — only 1 ML engineer understands the OCR pipeline | Low | High | Documentation; pair programming; cross-training; vendor fallback for OCR (if in-house model fails) |

---

## 12. Appendix: User Personas

### Persona 1: Ramesh the Kirana Owner

| Attribute | Detail |
|---|---|
| **Name** | Ramesh Kumar |
| **Age** | 42 |
| **Location** | Patna, Bihar |
| **Business** | Small grocery store, 8 years running |
| **Monthly Turnover** | ₹2–3 lakh |
| **GST Status** | Registered (GSTIN active) |
| **Tech Comfort** | Moderate — uses WhatsApp, GPay, and a basic Nokia Android phone |
| **Language** | Hindi (primary), basic English |
| **Pain Points** | 1. Supplier invoices are paper-based and often lost. 2. Takes 2–3 hours every quarter to gather invoices for his CA. 3. Cannot recall how much he spent on "sweets" (a proxy for personal vs. business mixing). 4. UPI payments come into his personal GPay and business GPay — he doesn't know which is which. |
| **Goals** | Save time during GST filing; know his true monthly profit; stop losing paper invoices. |
| **Quote** | *"Mujhe apne kharch ki exact list chahiye, warna CA ke paas jaake sharam aati hai."* |

---

### Persona 2: Priya the Freelance Designer

| Attribute | Detail |
|---|---|
| **Name** | Priya Sharma |
| **Age** | 28 |
| **Location** | Bengaluru, Karnataka |
| **Business** | Independent UI/UX designer |
| **Monthly Income** | ₹60,000–₹1,20,000 |
| **GST Status** | Voluntary (registered for ITC claims) |
| **Tech Comfort** | High — uses Mac, Figma, Notion, multiple SaaS tools |
| **Language** | English (primary), conversational Hindi |
| **Pain Points** | 1. Receives invoices from tools (Figma, Adobe, Upwork) as PDFs — forgets to log them. 2. Struggles to match Upwork income with expense categories. 3. Her CA asks for organized data 2 weeks before filing — she scrambles every quarter. 4. Doesn't know which expenses qualify for ITC. |
| **Goals** | Automate expense tracking; get ITC alerts; spend less time on bookkeeping. |
| **Quote** | *"I want something that just works in the background — I'm a designer, not an accountant."* |

---

### Persona 3: Arjun the Mobile Mechanic

| Attribute | Detail |
|---|---|
| **Name** | Arjun Yadav |
| **Age** | 35 |
| **Location** | Indore, Madhya Pradesh |
| **Business** | Two-wheeler repair service, home visits |
| **Monthly Income** | ₹25,000–₹45,000 |
| **GST Status** | Not registered (below threshold) |
| **Tech Comfort** | Low-to-moderate — uses WhatsApp for quotes, GPay for payments, no other apps |
| **Language** | Hindi (primary) |
| **Pain Points** | 1. Buys spare parts from 4–5 local shops — no invoices, just cash/UPI. 2. Cannot remember which customer paid and which didn't. 3. Has no idea what he earns monthly vs. what he spends on parts. 4. His "ledger" is a torn notebook that gets wet in the rain. |
| **Goals** | Track who owes him money; know his weekly earnings; stop relying on a notebook. |
| **Quote** | *"Meri kitaab bhig gayi, aur saare data udd gaya. Ab phone mein rakhunga."* |

---

### Persona 4: Kavita the Boutique Owner

| Attribute | Detail |
|---|---|
| **Name** | Kavita Mehta |
| **Age** | 38 |
| **Location** | Jaipur, Rajasthan |
| **Business** | Women's clothing boutique |
| **Monthly Turnover** | ₹4–6 lakh |
| **GST Status** | Registered |
| **Tech Comfort** | Moderate — uses Instagram for business, WhatsApp for orders, Paytm for payments |
| **Language** | Hindi (primary), some English |
| **Pain Points** | 1. Buys inventory from 10+ wholesalers — managing purchase invoices is chaotic. 2. Needs to know which clothing category (sarees, kurtis, jewelry) is most profitable. 3. Her CA charges ₹2,500 per quarter and still asks for data repeatedly. 4. Sends payment reminders to 20–30 wholesale suppliers manually via WhatsApp. |
| **Goals** | Know which product lines are most profitable; reduce CA coordination time; auto-send payment reminders. |
| **Quote** | *"Har quarter CA ko data bhejne mein 2 din lag jaate hain. Woh bhi galat dal dete hain kahi-kahi."* |

---

### Persona 5: Deepak the CA (Power User / Influencer)

| Attribute | Detail |
|---|---|
| **Name** | Deepak Agarwal |
| **Age** | 50 |
| **Location** | Delhi |
| **Business** | Practicing Chartered Accountant, 20 years experience |
| **Clients** | 85 MSMEs and freelancers |
| **Tech Comfort** | High — uses Tally, QuickBooks, ClearTax professionally |
| **Pain Points** | 1. 60% of his clients send messy Excel sheets or WhatsApp photos of invoices. 2. Spends 3–5 hours per client per quarter cleaning up data. 3. Wants clients to send pre-organized, GST-compliant data. 4. Manually verifies each invoice for GSTIN validity. |
| **Goals** | Reduce data-cleaning time; get GST-ready data from clients in a standard format; onboard more clients without increasing workload. |
| **Quote** | *"Agar mere 50 clients se data is format mein aaye, mera kaam aadha ho jaega."* |

---

## Appendix A: Glossary

| Term | Definition |
|---|---|
| **GSTR-1** | Monthly/quarterly return detailing all outward supplies (sales). |
| **GSTR-3B** | Monthly/quarterly summary return showing tax liability and ITC claims. |
| **ITC (Input Tax Credit)** | Credit for GST paid on business inputs/purchases, claimable against output GST liability. |
| **HSN/SAC Code** | Harmonized System of Nomenclature / Services Accounting Code — standardized codes for goods and services under GST. |
| **UPI** | Unified Payments Interface — India's real-time payment system (Google Pay, PhonePe, etc.). |
| **Khata** | Traditional ledger book used by Indian small businesses to record credit transactions. |
| **MSME** | Micro, Small & Medium Enterprises. |
| **NPCI** | National Payments Corporation of India — the organization that operates UPI. |
| **GSTN** | Goods and Services Tax Network — the IT infrastructure for GST administration. |

---

## Appendix B: Open Questions

| # | Question | Owner | Target Resolution |
|---|---|---|---|
| 1 | Should we support Tally integration at launch or Phase 2? | Engineering | Pre-launch decision |
| 2 | What is the minimum Android version to support? (API 26 vs 24) | Engineering | Week 1 of dev |
| 3 | Should we include a built-in invoicing feature or integrate with a third-party tool? | Product | Phase 1 scope review |
| 4 | What is the CA referral commission structure? | Business | Phase 2 planning |
| 5 | Should we pursue a Khatabook partnership or compete directly? | Leadership | Before launch |

---

*This document is a living artifact. It will be updated as the product evolves. Last reviewed: 2026-09-06.*
