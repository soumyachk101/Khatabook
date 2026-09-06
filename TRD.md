# Khatabook AI — Technical Requirements Document

**Version:** 1.0.0
**Date:** 2026-09-06
**Status:** Draft
**Prepared By:** Product & Engineering Team

---

## Table of Contents

1. [Technical Overview & Architecture](#1-technical-overview--architecture)
2. [Technology Stack](#2-technology-stack)
3. [System Architecture Diagram](#3-system-architecture-diagram)
4. [API Design Principles](#4-api-design-principles)
5. [Scalability Requirements](#5-scalability-requirements)
6. [Security Requirements](#6-security-requirements)
7. [Performance Requirements](#7-performance-requirements)
8. [Third-Party Integrations](#8-third-party-integrations)
9. [Browser Compatibility](#9-browser-compatibility)
10. [Mobile Responsiveness](#10-mobile-responsiveness)
11. [Disaster Recovery & Backup Strategy](#11-disaster-recovery--backup-strategy)
12. [Monitoring & Logging](#12-monitoring--logging)
13. [Development Environment Setup](#13-development-environment-setup)
14. [Testing Strategy](#14-testing-strategy)

---

## 1. Technical Overview & Architecture

### 1.1 Product Summary

Khatabook AI is an AI-powered invoice and receipt scanner designed for Indian freelancers and small businesses. The application captures receipt/invoice images, extracts structured financial data using OCR and LLM-powered intelligence, and provides users with dashboards, expense tracking, GST computation, and payment reminders. The core value proposition is eliminating manual bookkeeping through intelligent automation.

### 1.2 Key Capabilities

- **Smart Receipt Scanning**: Upload or photograph receipts/invoices; AI extracts vendor name, date, items, amounts, taxes (CGST/SGST/IGST), and invoice numbers.
- **Dashboard & Insights**: Visual summaries of income, expenses, profit/loss, tax liability, and category-wise spending.
- **Invoice Generation**: Create and send professional invoices to clients directly from the platform.
- **Payment Integration**: Accept payments via UPI, cards, and net banking through Razorpay.
- **GST Compliance**: Automatic GST calculation, ITC tracking, and GSTR-1-ready reports.
- **WhatsApp Notifications**: Automated payment reminders and invoice delivery via WhatsApp Business API.
- **Multi-language Support**: English and major Indian languages (Hindi, Tamil, Telugu, Kannada, Bengali, Marathi, Gujarati).

### 1.3 Architecture Philosophy

The system follows a **modern monorepo-lite** architecture where the Next.js frontend and API routes handle most concerns, with a dedicated Node.js microservice for heavy AI/OCR processing. This hybrid approach minimizes operational overhead while enabling horizontal scaling of compute-intensive tasks.

The architecture is built on the following principles:

- **Separation of Concerns**: Frontend handles UI/UX, Next.js API routes manage auth-adjacent logic, and the dedicated backend microservice handles OCR, text extraction, and report generation.
- **Edge-First Delivery**: Static assets and SSR pages are deployed on Vercel's edge network for sub-500ms global response times.
- **Queue-Based Async Processing**: OCR tasks are queued via Redis/Bull and processed asynchronously to avoid blocking user-facing requests.
- **Serverless-First with Escape Hatch**: Most workloads run serverlessly; the Node.js microservice on Railway provides a fallback for long-running tasks.
- **Data Privacy by Design**: All financial data is encrypted at rest and in transit. PII is minimized and tokenized where possible.

---

## 2. Technology Stack

### 2.1 Frontend

| Layer | Technology | Purpose |
|---|---|---|
| Framework | **Next.js 14 (App Router)** | SSR, SSG, API routes, file-based routing |
| UI Library | **React 18** | Component-based UI |
| Styling | **Tailwind CSS v3** | Utility-first CSS framework |
| Components | **shadcn/ui** | Pre-built accessible component primitives |
| State Management | **Zustand** | Lightweight client-side state |
| Data Fetching | **TanStack Query (React Query)** | Server state management, caching |
| Forms | **React Hook Form + Zod** | Type-safe form validation |
| Charts | **Recharts** | Dashboard data visualization |
| Animations | **Framer Motion** | Micro-interactions and transitions |
| i18n | **next-intl** | Internationalization for Indian languages |
| Image Handling | **next/image** | Optimized image delivery and lazy loading |

### 2.2 Backend

| Layer | Technology | Purpose |
|---|---|---|
| API Layer | **Next.js API Routes** | Auth-adjacent CRUD, user management |
| Compute Service | **Node.js (Express/Fastify)** | OCR processing, report generation, batch jobs |
| Job Queue | **BullMQ** | Async job processing with Redis |
| File Upload | **Supabase Storage** | Receipt image storage with CDN |
| Object Storage | **Supabase Storage** | Receipt/invoice image storage with CDN |
| Auth | **Clerk** (primary) / **Supabase Auth** (fallback) | Authentication, session management |
| Database | **PostgreSQL (Supabase)** | Primary data store |
| Cache | **Redis (Upstash / Railway)** | Session cache, rate limiting, job queue |

### 2.3 AI / ML

| Layer | Technology | Purpose |
|---|---|---|
| Primary OCR | **OpenAI GPT-4o** | Vision-based OCR, text extraction, structured data parsing |
| Fallback OCR | **Tesseract.js** | Offline/browser-based OCR fallback |
| Text Processing | **OpenAI API (GPT-4o-mini)** | Data normalization, category classification |
| Embeddings | **OpenAI text-embedding-3-small** | Semantic search across receipts |

### 2.4 Payments

| Technology | Purpose |
|---|---|
| **Razorpay** | Payment gateway, UPI, cards, net banking, subscriptions, payment links |

### 2.5 Notifications & Communications

| Technology | Purpose |
|---|---|
| **WhatsApp Business API** | Invoice delivery, payment reminders, status updates |
| **Resend / SendGrid** | Transactional email (invoice, receipts, password reset) |

### 2.6 Infrastructure & Deployment

| Layer | Technology | Purpose |
|---|---|---|
| Frontend Hosting | **Vercel** | Next.js deployment, edge network, analytics |
| Backend Hosting | **Railway** (primary) / **Render** (fallback) | Node.js microservice deployment |
| Database | **Supabase (PostgreSQL)** | Managed PostgreSQL with built-in auth, storage |
| Cache | **Upstash Redis** | Serverless Redis for caching and job queues |
| CI/CD | **GitHub Actions** | Automated testing, linting, deployment |
| DNS | **Cloudflare** | DNS, DDoS protection, SSL |
| Secrets | **Vercel Environment Variables** / **Railway Variables** | Secure secret management |

### 2.7 Observability

| Layer | Technology | Purpose |
|---|---|---|
| Error Tracking | **Sentry** | Error monitoring, performance profiling |
| Analytics | **Vercel Analytics** | Web vitals, user analytics |
| Logging | **Railway Logs + Loki** | Centralized log aggregation |
| Uptime | **UptimeRobot / Better Uptime** | External uptime monitoring |

---

## 3. System Architecture Diagram

```mermaid
flowchart TD
 subgraph Client["👤 Client Layer"]
 WEB["Web App<br/>Next.js 14 + React"]
 MOB["Mobile Browser<br/>Responsive PWA"]
 end

 subgraph Edge["🌐 Edge / CDN"]
 VERCEL["Vercel Edge Network<br/>SSR / SSG / ISR"]
 CF["Cloudflare<br/>DNS + DDoS + SSL"]
 end

 subgraph APILayer["🔌 API Layer"]
 NAPI["Next.js API Routes<br/>Auth + CRUD + Webhooks"]
 BMICRO["Node.js Backend<br/>Express / Fastify"]
 end

 subgraph Services["⚙️ Services Layer"]
 QUEUE["BullMQ Job Queue<br/>OCR + Batch Jobs"]
 OCR_GPT["OpenAI GPT-4o<br/>Vision OCR + Extraction"]
 OCR_TESS["Tesseract.js<br/>Offline Fallback OCR"]
 RAZORPAY["Razorpay<br/>Payments + Subscriptions"]
 WA["WhatsApp Business API<br/>Notifications"]
 EMAIL["Resend / SendGrid<br/>Transactional Emails"]
 end

 subgraph Data["💾 Data Layer"]
 PG[(PostgreSQL<br/>Supabase<br/>Users, Receipts, Invoices)]
 REDIS[(Redis<br/>Upstash<br/>Cache + Queue)]
 STORAGE[(Supabase Storage<br/>Receipt Images + PDFs)]
 end

 subgraph Observability["📊 Observability"]
 SENTRY["Sentry<br/>Error Tracking"]
 ANALYTICS["Vercel Analytics<br/>Web Vitals"]
 LOGS["Railway Logs<br/>Application Logs"]
 end

 WEB --> CF
 MOB --> CF
 CF --> VERCEL
 VERCEL --> NAPI
 VERCEL --> BMICRO

 NAPI --> PG
 NAPI --> REDIS
 NAPI --> RAZORPAY
 NAPI --> EMAIL

 BMICRO --> QUEUE
 QUEUE --> OCR_GPT
 QUEUE --> OCR_TESS
 QUEUE --> PG
 QUEUE --> STORAGE

 BMICRO --> RAZORPAY
 BMICRO --> WA
 BMICRO --> EMAIL

 NAPI -.-> SENTRY
 BMICRO -.-> SENTRY
 NAPI -.-> ANALYTICS
 BMICRO -.-> LOGS

 style WEB fill:#3b82f6,color:#fff
 style MOB fill:#60a5fa,color:#fff
 style VERCEL fill:#000,color:#fff
 style CF fill:#f97316,color:#fff
 style NAPI fill:#8b5cf6,color:#fff
 style BMICRO fill:#a855f7,color:#fff
 style OCR_GPT fill:#10b981,color:#fff
 style OCR_TESS fill:#10b981,color:#fff
 style PG fill:#ef4444,color:#fff
 style REDIS fill:#ef4444,color:#fff
 style STORAGE fill:#06b6d4,color:#fff
 style SENTRY fill:#f59e0b,color:#fff
 style ANALYTICS fill:#6366f1,color:#fff
```

### 3.1 Data Flow — Receipt Scanning

```
User Uploads Image
 │
 ▼
 Next.js API Route (receives file)
 │
 ▼
 Supabase Storage (stores original image)
 │
 ▼
 BullMQ Queue (job enqueued)
 │
 ▼
 Node.js Backend (picks up job)
 │
 ├──▶ Tesseract.js (local OCR attempt)
 │ │
 │ ├── Success? → Parse & normalize
 │ └── Fail? → Fallback
 │
 └──▶ OpenAI GPT-4o (Vision API)
 │
 ▼
 Structured JSON output
 │
 ▼
 PostgreSQL (save receipt record)
 │
 ▼
 WebSocket / Poll → Frontend updates
```

---

## 4. API Design Principles

### 4.1 RESTful Conventions

All API endpoints follow REST principles with the following conventions:

| Aspect | Convention |
|---|---|
| **Base URL** | `/api/v1/` |
| **HTTP Methods** | `GET` (read), `POST` (create), `PUT` (full update), `PATCH` (partial update), `DELETE` (remove) |
| **Resource Naming** | Plural lowercase nouns: `/api/v1/receipts`, `/api/v1/invoices` |
| **Nested Resources** | `/api/v1/users/{userId}/receipts` |
| **Filtering** | Query params: `?status=processed&category=food&date_from=2024-01-01` |
| **Pagination** | Cursor-based: `?cursor=abc123&limit=20` |
| **Sorting** | `?sort=date_desc` |
| **Field Selection** | `?fields=id,vendor,amount,date` |

### 4.2 Response Format

All responses use a consistent envelope:

```json
{
 "success": true,
 "data": { ... },
 "meta": {
 "page": 1,
 "limit": 20,
 "total": 142,
 "hasMore": true
 },
 "error": null
}
```

Error responses:

```json
{
 "success": false,
 "data": null,
 "meta": null,
 "error": {
 "code": "VALIDATION_ERROR",
 "message": "Amount must be a positive number",
 "field": "amount"
 }
}
```

### 4.3 Versioning

- URL-based versioning: `/api/v1/`, `/api/v2/`
- Backward compatibility maintained for at least 6 months
- Deprecation headers sent for old versions: `Sunset: Sat, 01 Mar 2025 00:00:00 GMT`
- Migration guides published in the developer portal

### 4.4 Rate Limiting

| Tier | Requests/min | Burst | Scope |
|---|---|---|---|
| **Free** | 60 | 10 | Per user/IP |
| **Pro** | 300 | 50 | Per user |
| **Enterprise** | 1000 | 100 | Per user/org |

Rate limit headers returned on every response:

```
X-RateLimit-Limit: 300
X-RateLimit-Remaining: 287
X-RateLimit-Reset: 1693900800
```

Rate limiting is implemented via Redis (Upstash) with a sliding window algorithm.

### 4.5 Authentication

All authenticated endpoints require a Bearer token:

```
Authorization: Bearer <clerk_jwt_or_supabase_jwt>
```

Tokens are verified server-side against Clerk/Supabase Auth. Webhook endpoints (Razorpay, WhatsApp) use HMAC signature verification.

### 4.6 Idempotency

Mutating endpoints (`POST`, `PUT`, `PATCH`, `DELETE`) accept an `Idempotency-Key` header. Duplicate requests within 24 hours return the cached response, preventing double charges or duplicate records.

---

## 5. Scalability Requirements

### 5.1 User Scale Targets

| Milestone | Users | Monthly Active Users | Receipts/Day | Architecture |
|---|---|---|---|---|
| **MVP** | 1,000 | 500 | 5,000 | Single Vercel instance + Railway hobby |
| **Growth** | 10,000 | 5,000 | 50,000 | Vercel Pro + Railway Standard (2 instances) |
| **Scale** | 100,000 | 50,000 | 500,000 | Vercel Enterprise + Railway Pro (auto-scaling, 3-5 instances) |
| **Enterprise** | 1,000,000 | 500,000 | 5,000,000 | Multi-region, read replicas, dedicated OCR cluster |

### 5.2 Scaling Strategies

#### 5.2.1 Database (PostgreSQL via Supabase)

- **Read Replicas**: At 100K users, provision 2 read replicas for dashboard queries; write traffic stays on primary.
- **Connection Pooling**: Supabase PgBouncer enabled; max connections capped at 100.
- **Partitioning**: Receipts table partitioned by `created_at` (monthly) when row count exceeds 10M.
- **Indexing**: Composite indexes on `(user_id, created_at DESC)`, `(user_id, category)`. Full-text search index on `vendor_name`.
- **Query Optimization**: N+1 queries eliminated via joins; heavy aggregations precomputed in materialized views refreshed hourly.

#### 5.2.2 Caching (Redis / Upstash)

- **L1 (Client)**: TanStack Query caches dashboard data for 30 seconds.
- **L2 (CDN)**: Static API responses cached at Vercel edge with `Cache-Control: s-maxage=60`.
- **L3 (Redis)**: Session data, rate limit counters, OCR job status, computed totals cached with TTL.

#### 5.2.3 OCR Processing (Node.js Backend)

- **Horizontal Scaling**: BullMQ workers auto-scale on Railway based on queue depth.
- **Batching**: Multiple images in a single GPT-4o batch request where possible.
- **Graceful Degradation**: If GPT-4o is slow, immediately attempt Tesseract.js.
- **Rate Limiting**: OpenAI API calls limited to 100 req/min on Growth, 500 req/min on Scale.

#### 5.2.4 File Storage (Supabase Storage)

- CDN-backed by default; images served from nearest edge location.
- Automatic image resizing and WebP conversion via Supabase Image Transformation.
- Lifecycle policies: raw uploads deleted after 30 days if processed successfully (originals retained for 90 days).

#### 5.2.5 Frontend (Vercel)

- Edge Middleware for auth checks (avoids cold starts on serverless functions).
- Incremental Static Regeneration (ISR) for marketing pages.
- On-demand Revalidation for dashboard pages after data changes.

---

## 6. Security Requirements

### 6.1 Data Encryption

| Data Type | At Rest | In Transit |
|---|---|---|
| Database (PostgreSQL) | AES-256 (Supabase managed) | TLS 1.3 |
| File Storage (Supabase) | Server-side encryption | TLS 1.3 |
| Redis | TLS (Upstash) | TLS 1.3 |
| API Communication | — | TLS 1.3 enforced |
| WebSocket | — | TLS 1.3 + WSS |

All secrets (API keys, database credentials, Razorpay keys) are stored in Vercel Environment Variables (encrypted at rest) and Railway Variables. No secrets in code or git.

### 6.2 PII Handling

Financial data is highly sensitive. The following measures apply:

- **Data Minimization**: Only collect fields necessary for functionality. No SSN/Aadhaar collected (except optional for invoicing).
- **PII Identification**: Fields classified as PII: `email`, `phone`, `name`, `address`, `bank_details`, `invoice_number`, `gstin`. These are tagged in the database schema.
- **Access Controls**: Row-level security (RLS) in PostgreSQL ensures users can only access their own data. Service accounts have scoped permissions.
- **Data Retention**: Raw receipt images retained 90 days; processed data retained indefinitely (user can export/delete).
- **Right to Erasure**: Users can delete their account; all associated data is purged within 30 days (GDPR/DPDP compliance).

### 6.3 Compliance

#### 6.3.1 Indian Data Compliance (DPDP Act, 2023)

- Data localization: All personal data stored on servers within India (Supabase offers India region; AWS Mumbai for Railway).
- Data Protection Officer (DPO) contact published on privacy policy.
- Consent management: Explicit consent collected for data processing, third-party sharing, and marketing communications.
- Breach notification: 72-hour notification to affected users and the Data Protection Board.

#### 6.3.2 GDPR (for EU Users / Global Reach)

- Lawful basis for processing: Legitimate interest (service provision) + consent (marketing).
- Data Processing Agreement (DPA) signed with all sub-processors (Supabase, Razorpay, OpenAI, Vercel, Railway, Resend).
- Standard Contractual Clauses (SCCs) for data transfers outside the EU.
- User rights: Access, rectification, erasure, portability, objection.

#### 6.3.3 Razorpay Security Standards

- PCI DSS Level 1 compliant (Razorpay handles all card data; Khatabook AI never touches raw card numbers).
- Webhook signatures verified using Razorpay's HMAC-SHA256 scheme.
- Payment links and invoices use Razorpay's hosted pages; no card data passes through our servers.
- Razorpay keys stored as encrypted environment variables; different keys for sandbox and production.

### 6.4 Application Security

- **Input Validation**: All inputs validated with Zod schemas on both client and server.
- **SQL Injection Prevention**: Parameterized queries via Supabase client; no raw SQL.
- **XSS Prevention**: React's built-in escaping + DOMPurify for user-generated HTML.
- **CSRF Protection**: SameSite cookies + CSRF tokens on state-changing API calls.
- **Content Security Policy (CSP)**: Strict CSP headers configured in Next.js; `unsafe-eval` disabled in production.
- **Dependency Scanning**: `npm audit` + Snyk in CI pipeline; weekly dependency updates.
- **Secret Rotation**: API keys rotated quarterly; automated rotation for Supabase service keys.

---

## 7. Performance Requirements

### 7.1 Core Performance Budgets

| Metric | Target | Measurement |
|---|---|---|
| **Receipt Scanning** | < 3 seconds end-to-end | Upload → structured data displayed |
| **Dashboard Load** | < 1 second (LCP) | Largest Contentful Paint |
| **API Response** | < 500ms (p95) | All non-OCR API endpoints |
| **OCR API Response** | < 5 seconds (p95) | OCR processing endpoint |
| **Time to Interactive** | < 2 seconds | TTI on 3G mid-tier device |
| **First Contentful Paint** | < 1 second | FCP |
| **Cumulative Layout Shift** | < 0.1 | CLS |

### 7.2 Performance Strategy

- **Image Optimization**: Images compressed client-side (Sharp via `next/image`); max upload size 5MB; formats: JPEG, PNG, WebP.
- **Code Splitting**: Route-based and component-based code splitting; dynamic imports for heavy components (charts, editor).
- **Lazy Loading**: Images, modals, and below-fold content lazy-loaded.
- **CDN Caching**: Static assets cached at edge; API responses cached where appropriate.
- **Database Query Optimization**: All queries use indexes; N+1 eliminated; aggregations precomputed.
- **Edge Caching**: Vercel Edge Cache for static pages and public API responses.
- **Image Preloading**: Critical images preloaded; receipt thumbnails generated at multiple sizes.

---

## 8. Third-Party Integrations

### 8.1 Razorpay (Payments)

**Purpose**: Accept payments for invoices, subscriptions, and premium plans.

**Features Used**:
- Payment Links: Generated via API, sent via WhatsApp/Email
- Payment Pages: Hosted checkout pages (PCI DSS compliant)
- Subscriptions: Recurring billing for Pro/Business plans
- UPI AutoPay: Recurring payment mandates
- Webhooks: Payment success/failure events
- Refunds: API-driven refund processing

**Integration Points**:
- `POST /api/v1/payments/create-link` — Generate payment link for an invoice
- Webhook handler: `POST /api/v1/webhooks/razorpay` — Handle payment events
- Signature verification using Razorpay webhook secret

**Error Handling**:
- Retry failed payments with exponential backoff
- Notify user via WhatsApp/Email on payment failure
- Auto-cancel pending payments after 24 hours

### 8.2 WhatsApp Business API

**Purpose**: Invoice delivery, payment reminders, status updates.

**Use Cases**:
- Send invoice PDF as WhatsApp document
- Payment reminders (3 days before due, on due date, 7 days overdue)
- Payment confirmation notifications
- OTP delivery (fallback if email/SMS fails)

**Implementation**:
- Messages templated per WhatsApp guidelines
- Opt-in/opt-out managed per user preference
- Rate limited: max 1 message/day per user to avoid spam

### 8.3 Email (Resend / SendGrid)

**Purpose**: Transactional emails — invoice delivery, receipts, password reset, welcome.

**Templates**:
- Invoice email (HTML + PDF attachment)
- Payment receipt
- Weekly/monthly expense summary
- Password reset / email verification
- Account deletion confirmation

**Deliverability**:
- SPF, DKIM, DMARC configured
- Dedicated sending domain
- Bounce/complaint handling via webhooks

### 8.4 Tesseract.js (Offline OCR Fallback)

**Purpose**: Browser-based OCR when GPT-4o is unavailable or for offline use.

**Behavior**:
- Loaded lazily (only when GPT-4o fails or network is unavailable)
- Web Worker for non-blocking processing
- Supports English, Hindi, and major Indian scripts
- Accuracy lower than GPT-4o; results flagged for user review
- Falls back gracefully: "We couldn't auto-extract data. Please fill in the details."

### 8.5 OpenAI (GPT-4o)

**Purpose**: Primary OCR and text extraction engine.

**Features Used**:
- Vision API for receipt/invoice image analysis
- Structured output (JSON mode) for field extraction
- Batch API for bulk processing (discounted pricing)
- Function calling for data normalization

**Cost Optimization**:
- GPT-4o-mini used for text processing (categorization, normalization)
- Images resized to max 1024px before sending to API
- Cached results for identical images (deduplication by image hash)
- Batch API for offline bulk processing (50% cost reduction)

---

## 9. Browser Compatibility

### 9.1 Supported Browsers

| Browser | Versions | Notes |
|---|---|---|
| **Chrome** | Latest 2 stable versions | Primary development target |
| **Firefox** | Latest 2 stable versions | Fully supported |
| **Safari** | Latest 2 stable versions | iOS Safari included; WebP support verified |
| **Edge** | Latest 2 stable versions | Chromium-based; full support |
| **Samsung Internet** | Latest version | Android primary browser in India |
| **Mobile Chrome** | Latest 2 stable versions | Android primary target |

### 9.2 Feature Requirements

| Feature | Minimum Support | Polyfill / Fallback |
|---|---|---|
| ES2022 | All supported browsers | Babel transpilation for older |
| CSS Grid / Flexbox | All supported browsers | No fallback needed |
| WebP Images | Chrome 32+, Firefox 65+, Safari 14+ | JPEG fallback for older Safari |
| Web Workers | All supported browsers | Required for Tesseract.js |
| WebAssembly | Chrome 57+, Firefox 52+, Safari 11+ | Required for Tesseract.js |
| IndexedDB | All supported browsers | Used for offline receipt queue |
| Service Worker | Chrome 40+, Firefox 44+, Safari 11.1+ | PWA offline support |
| WebRTC (Camera) | All supported browsers | Used for live receipt capture |
| Clipboard API | All supported browsers | Paste image from clipboard |

### 9.3 Progressive Enhancement

- Core functionality (view receipts, scan via upload) works without JavaScript
- Enhanced experience (live camera, instant preview) requires modern JS
- PWA installable on supported mobile browsers
- Graceful degradation: if OCR fails, manual entry form is always available

---

## 10. Mobile Responsiveness

### 10.1 Breakpoints (Tailwind CSS)

| Breakpoint | Width | Target |
|---|---|---|
| `sm` | 640px+ | Large phones (landscape) |
| `md` | 768px+ | Tablets (portrait) |
| `lg` | 1024px+ | Small laptops |
| `xl` | 1280px+ | Desktops |
| `2xl` | 1536px+ | Large desktops |

### 10.2 Responsive Requirements

| Component | Mobile (< 768px) | Tablet (768-1024px) | Desktop (> 1024px) |
|---|---|---|---|
| **Navigation** | Bottom tab bar / hamburger menu | Sidebar collapse | Full sidebar |
| **Dashboard** | Stacked cards, 1 column | 2-column grid | 3-4 column grid |
| **Receipt Scanner** | Full-width camera viewport | Centered with max-width | Centered with max-width |
| **Forms** | Full-width inputs, stacked labels | Side-by-side where space allows | Multi-column layouts |
| **Tables** | Card-based layout (rows become cards) | Scrollable table | Full table |
| **Charts** | Simplified, touch-optimized | Full charts | Full charts |
| **Modals** | Full-screen sheets | Centered modal | Centered modal |
| **Camera** | Native camera UI, rear-facing default | Same | Optional front-facing option |

### 10.3 Touch Optimization

- Minimum tap target: 44x44px (Apple HIG)
- No hover-dependent interactions on mobile
- Swipe gestures for list actions (archive, delete)
- Pull-to-refresh on receipt list
- Long-press for context menu
- Camera shutter button: large, bottom-center, thumb-reachable

### 10.4 Mobile-Specific Features

- **Camera Access**: Direct camera capture via `<input type="file" accept="image/*" capture="environment">`
- **Image Gallery**: Access device photo library for batch upload
- **Share Extension**: Share receipt images from other apps into Khatabook AI
- **PWA**: Installable from home screen; works offline for viewing receipts
- **Push Notifications**: Payment reminders via browser push (with permission)
- **Biometric Auth**: WebAuthn / Face ID for app lock

### 10.5 Performance on Mobile

- Target: Full dashboard loads in < 2s on 3G connection
- Images: Lazy-loaded, progressive WebP, responsive srcset
- JS Bundle: < 200KB initial load (gzipped)
- Offline queue: Receipts uploaded while offline are queued and synced when connectivity returns

---

## 11. Disaster Recovery & Backup Strategy

### 11.1 Backup Schedule

| Data Type | Frequency | Retention | Method |
|---|---|---|---|
| **Database (PostgreSQL)** | Continuous (WAL archiving) | 30 days point-in-time recovery | Supabase automated backups |
| **Database Full Backup** | Daily (automated) | 30 days | Supabase pg_dump |
| **File Storage (Receipt Images)** | Continuous replication | 30 days | Supabase Storage multi-AZ |
| **Configuration / Secrets** | Every change | Indefinite | Git (encrypted) + Vercel/Railway snapshots |

### 11.2 Recovery Objectives

| Scenario | RTO (Recovery Time Objective) | RPO (Recovery Point Objective) |
|---|---|---|
| **Database failure** | < 1 hour | < 5 minutes (WAL-based) |
| **Full platform outage** | < 4 hours | < 1 hour |
| **Data corruption** | < 24 hours | < 24 hours (daily backup) |
| **Regional outage (Vercel/Railway)** | < 2 hours (failover) | < 15 minutes |

### 11.3 Disaster Recovery Plan

1. **Database Failover**: Supabase provides automatic failover to standby replica. RTO < 60 seconds.
2. **Backend Failover**: Railway auto-restarts failed containers; multi-region deployment enabled.
3. **Frontend Failover**: Vercel provides multi-region edge deployment; DNS failover via Cloudflare.
4. **Storage Failover**: Supabase Storage is multi-AZ; no user action required.
5. **Manual Recovery Steps**: Documented runbook for:
 - Restoring from point-in-time backup
 - Rebuilding indexes after large data restoration
 - Verifying data integrity post-recovery
 - Notifying users of service interruption

### 11.4 Backup Verification

- Monthly restore drill: Restore a full backup to a staging environment and verify data integrity.
- Automated checksum verification on all backup files.
- Backup success/failure alerts sent to engineering team.

---

## 12. Monitoring & Logging

### 12.1 Error Tracking — Sentry

| Aspect | Configuration |
|---|---|
| **Projects** | Separate projects for `khatabook-web` (frontend) and `khatabook-api` (backend) |
| **Environment Tags** | `production`, `staging`, `development` |
| **Release Tracking** | GitHub commit SHA tagged on each deploy |
| **Source Maps** | Uploaded automatically via Vercel/Railway integration |
| **Alerts** | Slack + email on new error types; PagerDuty for production crashes |
| **Performance** | Sentry APM enabled; transaction tracing for OCR pipeline |
| **PII Scrubbing** | All email/phone fields scrubbed before Sentry ingest |

### 12.2 Web Analytics — Vercel Analytics

| Metric | Tracked |
|---|---|
| Web Vitals | LCP, FID, CLS, FCP, TTFB |
| Page Views | Per route, with source attribution |
| Custom Events | Receipt scan initiated, scan completed, payment link clicked |
| Real Users | RUM data from actual user sessions |

### 12.3 Application Logging

| Layer | Tool | Retention |
|---|---|---|
| **Frontend** | Vercel Logs | 7 days |
| **Backend** | Railway Logs + Loki (self-hosted) | 30 days |
| **Database** | Supabase Logs (pg_stat_statements) | 7 days |

**Log Levels**:
- `ERROR`: Failures requiring investigation (OCR failure, payment error)
- `WARN`: Degraded but recoverable (OCR fallback to Tesseract, rate limit hit)
- `INFO`: Notable events (user signup, receipt processed, payment received)
- `DEBUG`: Development only; disabled in production

**Structured Logging**:
All logs use JSON format with consistent fields:

```json
{
 "timestamp": "2026-09-06T10:30:00Z",
 "level": "INFO",
 "service": "backend",
 "event": "receipt.processed",
 "userId": "usr_abc123",
 "receiptId": "rcpt_xyz789",
 "duration": 2400,
 "ocrEngine": "gpt4o",
 "confidence": 0.95,
 "traceId": "abc-123-def"
}
```

### 12.4 Uptime Monitoring

| Tool | Check | Frequency | Alert Channel |
|---|---|---|---|
| **Better Uptime** | `/api/health` endpoint | Every 60 seconds | Slack + SMS |
| **Pingdom** (optional) | Full page load of dashboard | Every 5 minutes | Email |

**Health Check Endpoint** (`GET /api/v1/health`):
```json
{
 "status": "healthy",
 "checks": {
 "database": "ok",
 "redis": "ok",
 "openai": "ok",
 "storage": "ok"
 },
 "timestamp": "2026-09-06T10:30:00Z",
 "uptime": 99.97
}
```

### 12.5 Alerting Thresholds

| Metric | Warning | Critical |
|---|---|---|
| API Error Rate | > 2% | > 5% |
| OCR Failure Rate | > 10% | > 25% |
| API Response Time (p95) | > 800ms | > 1500ms |
| Database Connection Pool | > 70% utilized | > 90% utilized |
| Queue Depth (OCR jobs) | > 500 | > 2000 |
| Frontend Error Rate | > 1% | > 3% |

---

## 13. Development Environment Setup

### 13.1 Prerequisites

| Tool | Version | Purpose |
|---|---|---|
| **Node.js** | >= 20.x LTS | Runtime |
| **pnpm** | >= 9.0 | Package manager (monorepo) |
| **Git** | >= 2.40 | Version control |
| **Docker** | >= 25.0 | Local PostgreSQL + Redis |
| **Supabase CLI** | Latest | Local Supabase (optional) |
| **OpenAI API Key** | — | Development OCR |
| **Razorpay Test Keys** | — | Payment testing |

### 13.2 Repository Structure

```
khatabook-ai/
├── apps/
│ ├── web/ # Next.js frontend
│ │ ├── src/
│ │ │ ├── app/ # App Router pages
│ │ │ ├── components/ # React components (shadcn/ui)
│ │ │ ├── lib/ # Utilities, API clients
│ │ │ └── hooks/ # Custom React hooks
│ │ ├── public/ # Static assets
│ │ ├── middleware.ts # Auth middleware
│ │ └── next.config.ts
│ │
│ └── backend/ # Node.js microservice
│ ├── src/
│ │ ├── routes/ # Express routes
│ │ ├── services/ # Business logic (OCR, parsing)
│ │ ├── workers/ # BullMQ workers
│ │ ├── middleware/ # Auth, validation, rate limit
│ │ └── utils/ # Helpers
│ ├── Dockerfile
│ └── package.json
│
├── packages/
│ ├── shared/ # Shared types, constants, utils
│ ├── ui/ # Shared UI component library
│ └── config/ # ESLint, TypeScript, Tailwind configs
│
├── .env.example # Template for all env vars
├── .env.local # Local dev env (git-ignored)
├── docker-compose.yml # Local PostgreSQL + Redis
├── pnpm-workspace.yaml # Monorepo workspace config
├── package.json # Root package.json
└── TRD.md # This document
```

### 13.3 Environment Variables

Key environment variables (full list in `.env.example`):

```env
# === Frontend ===
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_RAZORPAY_KEY_ID=
NEXT_PUBLIC_SENTRY_DSN=

# === Backend ===
DATABASE_URL=postgresql://user:pass@localhost:5432/khatabook
REDIS_URL=redis://localhost:6379
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
RESEND_API_KEY=
SENTRY_DSN=
PORT=4000
```

### 13.4 Local Setup Steps

```bash
# 1. Clone repository
git clone https://github.com/<org>/khatabook-ai.git
cd khatabook-ai

# 2. Install dependencies
pnpm install

# 3. Start local database (Docker)
docker compose up -d postgres redis

# 4. Run database migrations
pnpm db:migrate

# 5. Seed development data
pnpm db:seed

# 6. Start frontend (port 3000)
pnpm dev:web

# 7. Start backend (port 4000) — in another terminal
pnpm dev:backend

# 8. Run OCR worker
pnpm dev:worker

# 9. Open http://localhost:3000
```

### 13.5 Docker Compose (Local)

```yaml
# docker-compose.yml
services:
 postgres:
 image: postgres:16-alpine
 environment:
 POSTGRES_USER: khatabook
 POSTGRES_PASSWORD: devpass
 POSTGRES_DB: khatabook_dev
 ports:
 - "5432:5432"
 volumes:
 - pgdata:/var/lib/postgresql/data

 redis:
 image: redis:7-alpine
 ports:
 - "6379:6379"
 volumes:
 - redisdata:/data

volumes:
 pgdata:
 redisdata:
```

---

## 14. Testing Strategy

### 14.1 Testing Pyramid

```
 ╱ E2E (Playwright) ╲ ← 10% — Critical user journeys
 ╱────────────────────╲
 ╱ Integration (API) ╱╲ ← 30% — API routes, service boundaries
 ╱───────────────────╱ ╲
 ╱ Unit (Vitest/Jest) ╱ ╲ ← 60% — Functions, components, utilities
 ╱───────────────────╱
```

### 14.2 Unit Testing

| Layer | Tool | Scope |
|---|---|---|
| **Frontend** | **Vitest** + React Testing Library | Components, hooks, utilities, stores |
| **Backend** | **Vitest** | Services, workers, utilities, middleware |
| **Coverage Target** | — | ≥ 80% line coverage; 90% for critical paths |

**Frontend Unit Test Examples**:
- Receipt scanner component: camera access, file upload, preview rendering
- Dashboard: data fetching with mocked API, chart rendering, error states
- Invoice form: validation logic, field interactions, submission flow
- Auth: login/logout flows, session persistence, route protection

**Backend Unit Test Examples**:
- OCR service: GPT-4o response parsing, Tesseract.js fallback logic
- Receipt parser: field extraction, confidence scoring, normalization
- GST calculator: CGST/SGST/IGST computation, rounding rules
- Razorpay service: link generation, webhook signature verification

### 14.3 Integration Testing

| Layer | Tool | Scope |
|---|---|---|
| **API Integration** | **Vitest + Supertest** | Full API route testing with database |
| **Service Integration** | **Vitest** (with testcontainers) | Service-to-service communication |
| **Database Integration** | **Vitest** (with test database) | Query correctness, RLS policies |

**Key Integration Tests**:
- `POST /api/v1/receipts/upload` → image stored, OCR job queued, receipt record created
- `POST /api/v1/invoices` → invoice created, payment link generated, WhatsApp sent
- `POST /api/v1/webhooks/razorpay` → payment event processed, invoice marked paid
- OCR pipeline → image uploaded → job queued → processed → data returned

### 14.4 End-to-End Testing (Playwright)

| Test Category | Scenarios | Frequency |
|---|---|---|
| **Auth** | Sign up, log in, log out, password reset | Every PR |
| **Receipt Scanning** | Upload image, verify extraction, confirm/correct data | Every PR |
| **Invoice Flow** | Create invoice → send → simulate payment → verify status | Every PR |
| **Dashboard** | Load dashboard, verify charts, filter receipts | Every PR |
| **Settings** | Update profile, change preferences, export data | Nightly |
| **Payment** | Complete payment flow (Razorpay test mode) | Nightly |
| **Mobile** | All critical flows on mobile viewport (390x844) | Nightly |

**Playwright Configuration**:
```typescript
// playwright.config.ts
export default defineConfig({
 testDir: './e2e',
 use: {
 baseURL: 'http://localhost:3000',
 trace: 'on-first-retry',
 screenshot: 'only-on-failure',
 video: 'retain-on-failure',
 },
 projects: [
 { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
 { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
 { name: 'webkit', use: { ...devices['Desktop Safari'] } },
 { name: 'mobile-chrome', use: { ...devices['Pixel 5'] } },
 { name: 'mobile-safari', use: { ...devices['iPhone 12'] } },
 ],
});
```

### 14.5 Visual Regression Testing

- **Tool**: Playwright + Percy (optional)
- **Scope**: Key pages captured across breakpoints
- **Trigger**: On PR merge to main; manual runs for design changes

### 14.6 Performance Testing

| Tool | Scope | Frequency |
|---|---|---|
| **Lighthouse CI** | Every PR — performance, accessibility, SEO scores | Every PR |
| **k6** | API load testing (simulate 1000 concurrent users) | Before major releases |
| **Playwright** | E2E performance budget enforcement (LCP < 1s) | Every PR |

### 14.7 CI/CD Pipeline

```yaml
# .github/workflows/ci.yml
name: CI
on: [push, pull_request]

jobs:
 lint:
 runs-on: ubuntu-latest
 steps:
 - uses: actions/checkout@v4
 - uses: pnpm/action-setup@v4
 - run: pnpm install
 - run: pnpm lint

 typecheck:
 runs-on: ubuntu-latest
 steps:
 - uses: actions/checkout@v4
 - uses: pnpm/action-setup@v4
 - run: pnpm install
 - run: pnpm typecheck

 test-unit:
 runs-on: ubuntu-latest
 steps:
 - uses: actions/checkout@v4
 - uses: pnpm/action-setup@v4
 - run: pnpm install
 - run: pnpm test:unit --coverage

 test-e2e:
 runs-on: ubuntu-latest
 steps:
 - uses: actions/checkout@v4
 - uses: pnpm/action-setup@v4
 - run: pnpm install
 - run: pnpm test:e2e

 lighthouse:
 runs-on: ubuntu-latest
 steps:
 - uses: actions/checkout@v4
 - uses: pnpm/action-setup@v4
 - run: pnpm install
 - run: pnpm test:lighthouse
```

### 14.8 Manual QA Checklist

Before each release:

- [ ] All E2E tests pass in CI
- [ ] Lighthouse scores ≥ 90 across all metrics
- [ ] Tested on Chrome, Firefox, Safari, Edge (latest 2 versions)
- [ ] Tested on iOS Safari and Chrome Mobile
- [ ] Payment flow verified in Razorpay test mode
- [ ] WhatsApp notifications verified in test environment
- [ ] OCR accuracy tested with 50+ sample receipts (English + Hindi)
- [ ] GST calculation verified against manual computation
- [ ] Accessibility audit (axe DevTools) — no critical violations
- [ ] Security scan (`npm audit`) — no high/critical vulnerabilities

---

## Appendix A: Database Schema (Key Tables)

```sql
-- Users (managed by Clerk/Supabase Auth)
-- Extensions table linked to auth.users

CREATE TABLE profiles (
 id UUID REFERENCES auth.users(id) PRIMARY KEY,
 business_name TEXT,
 gstin TEXT,
 pan TEXT,
 phone TEXT,
 address JSONB,
 preferences JSONB DEFAULT '{}',
 plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'business')),
 created_at TIMESTAMPTZ DEFAULT NOW(),
 updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE receipts (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID REFERENCES auth.users(id) NOT NULL,
 image_url TEXT NOT NULL,
 thumbnail_url TEXT,
 vendor_name TEXT,
 invoice_number TEXT,
 date DATE,
 items JSONB DEFAULT '[]',
 subtotal DECIMAL(12,2),
 cgst DECIMAL(12,2) DEFAULT 0,
 sgst DECIMAL(12,2) DEFAULT 0,
 igst DECIMAL(12,2) DEFAULT 0,
 total DECIMAL(12,2),
 currency TEXT DEFAULT 'INR',
 category TEXT,
 confidence_score DECIMAL(3,2),
 raw_text TEXT,
 status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'confirmed', 'archived')),
 created_at TIMESTAMPTZ DEFAULT NOW(),
 updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE invoices (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID REFERENCES auth.users(id) NOT NULL,
 client_name TEXT NOT NULL,
 client_email TEXT,
 client_phone TEXT,
 client_gstin TEXT,
 items JSONB DEFAULT '[]',
 subtotal DECIMAL(12,2),
 cgst DECIMAL(12,2) DEFAULT 0,
 sgst DECIMAL(12,2) DEFAULT 0,
 igst DECIMAL(12,2) DEFAULT 0,
 total DECIMAL(12,2),
 currency TEXT DEFAULT 'INR',
 due_date DATE,
 status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'paid', 'overdue', 'cancelled')),
 razorpay_payment_link TEXT,
 pdf_url TEXT,
 created_at TIMESTAMPTZ DEFAULT NOW(),
 updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE categories (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID REFERENCES auth.users(id) NOT NULL,
 name TEXT NOT NULL,
 color TEXT DEFAULT '#3b82f6',
 parent_id UUID REFERENCES categories(id),
 is_default BOOLEAN DEFAULT FALSE,
 created_at TIMESTAMPTZ DEFAULT NOW(),
 UNIQUE(user_id, name)
);

-- RLS Policies
ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own receipts" ON receipts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own receipts" ON receipts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own receipts" ON receipts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own receipts" ON receipts FOR DELETE USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_receipts_user_created ON receipts(user_id, created_at DESC);
CREATE INDEX idx_receipts_user_category ON receipts(user_id, category);
CREATE INDEX idx_invoices_user_status ON invoices(user_id, status);
CREATE INDEX idx_invoices_due_date ON invoices(due_date) WHERE status IN ('sent', 'overdue');
```

---

## Appendix B: OpenAPI Specification (Excerpt)

```yaml
openapi: 3.1.0
info:
 title: Khatabook AI API
 version: 1.0.0
 description: API for Khatabook AI — AI-powered receipt and invoice management

servers:
 - url: https://api.khatabook.ai/v1
 description: Production

paths:
 /receipts:
 post:
 summary: Upload a receipt image
 requestBody:
 required: true
 content:
 multipart/form-data:
 schema:
 type: object
 properties:
 image:
 type: string
 format: binary
 responses:
 "201":
 description: Receipt uploaded, OCR queued
 content:
 application/json:
 schema:
 $ref: "#/components/schemas/ReceiptResponse"

 /receipts/{id}:
 get:
 summary: Get receipt details
 parameters:
 - name: id
 in: path
 required: true
 schema:
 type: string
 format: uuid
 responses:
 "200":
 description: Receipt details
 content:
 application/json:
 schema:
 $ref: "#/components/schemas/ReceiptResponse"

 /invoices:
 post:
 summary: Create an invoice
 requestBody:
 required: true
 content:
 application/json:
 schema:
 $ref: "#/components/schemas/CreateInvoiceRequest"
 responses:
 "201":
 description: Invoice created
 content:
 application/json:
 schema:
 $ref: "#/components/schemas/InvoiceResponse"

 /webhooks/razorpay:
 post:
 summary: Razorpay webhook handler
 requestBody:
 required: true
 content:
 application/json:
 schema:
 type: object
 responses:
 "200":
 description: Webhook processed

components:
 schemas:
 ReceiptResponse:
 type: object
 properties:
 id:
 type: string
 format: uuid
 vendor_name:
 type: string
 total:
 type: number
 date:
 type: string
 format: date
 status:
 type: string
 enum: [pending, processed, confirmed, archived]

 CreateInvoiceRequest:
 type: object
 required: [client_name, items, total]
 properties:
 client_name:
 type: string
 client_email:
 type: string
 format: email
 items:
 type: array
 items:
 type: object
 properties:
 description: { type: string }
 quantity: { type: number }
 rate: { type: number }
 amount: { type: number }
 total:
 type: number
 due_date:
 type: string
 format: date

 securitySchemes:
 BearerAuth:
 type: http
 scheme: bearer
 bearerFormat: JWT
```

---

## Appendix C: Acceptance Criteria

| Feature | Acceptance Criteria |
|---|---|
| Receipt Upload | User can upload image or take photo; image stored in Supabase Storage; OCR job queued within 2 seconds |
| OCR Extraction | Structured data (vendor, date, items, amounts, taxes) extracted and displayed within 3 seconds |
| Data Correction | User can edit any extracted field; changes saved to database |
| Dashboard | Revenue, expenses, profit/loss, tax liability displayed; filters by date range and category |
| Invoice Creation | User can create invoice with line items, taxes, and due date; PDF generated and downloadable |
| Payment Link | Razorpay payment link generated and shareable via WhatsApp/Email |
| GST Report | Monthly GST summary with CGST/SGST/IGST breakdown downloadable as CSV |
| Multi-language | UI available in English + 6 Indian languages; OCR works with English and Hindi receipts |
| PWA | Installable on mobile; works offline for viewing receipts |
| Account Deletion | User can delete account; all data purged within 30 days |

---

*End of Technical Requirements Document*
