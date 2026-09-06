# Khatabook AI — Monorepo Architecture

> **AI-Powered Financial Operating System for Indian Freelancers & SMBs**  
> Automated receipt OCR, intelligent UPI & expense categorization, real-time GST reconciliation (GSTR-1 & GSTR-3B), compliant invoicing, and cash flow analytics.

---

## 🏗️ Monorepo Architecture

This project is organized as a production-grade, modular monorepo cleanly decoupling the **Frontend** client application, **Backend** API & domain services, **Shared** contracts, and **Documentation**:

```
Khatabook-AI/
├── docs/                        # Specifications, PRDs, TRDs, and architecture blueprints
│   ├── PRD.md                   # Product Requirements Document
│   ├── TRD.md                   # Technical Requirements Document
│   ├── BACKEND_ARCHITECTURE.md  # Service layer design, queue, caching & API gateway
│   ├── API_SPECIFICATION.md     # Complete REST API specification
│   ├── DATABASE_SCHEMA.md       # PostgreSQL schema, RLS policies, & indexes
│   ├── UI_UX_DESIGN.md          # Design system tokens, layouts & components
│   └── ...                      # GTM, Pricing, Financial Models, Wireframes
│
├── frontend/                    # Next.js 14 / React client application
│   ├── src/
│   │   ├── app/                 # Next.js App Router (UI routes, layouts & pages)
│   │   │   ├── (auth)/          # Authentication views (Login, Signup, Reset Password)
│   │   │   ├── (dashboard)/     # Authenticated workspaces (Dashboard, Invoices, Expenses, GST, Receipts)
│   │   │   ├── layout.tsx       # Root layout & providers
│   │   │   ├── page.tsx         # Marketing landing page
│   │   │   └── globals.css      # Design tokens & Tailwind imports
│   │   ├── components/
│   │   │   ├── ui/              # Atomic design system components (Button, Card, Input, Tabs, Avatar)
│   │   │   ├── layout/          # DashboardShell, Sidebar, Navbar, Mobile navigation
│   │   │   └── features/        # Business feature modules (receipt scanner, invoice builder)
│   │   ├── store/               # Zustand client state management (authStore, etc.)
│   │   ├── hooks/               # Custom React lifecycle & query hooks
│   │   ├── lib/                 # Frontend helpers, client utilities, Supabase browser client
│   │   └── types/               # Frontend-specific types
│   ├── public/                  # Static assets, branding, icons, SVGs
│   ├── tailwind.config.ts       # Design system styling tokens
│   ├── next.config.mjs          # Next.js bundler configuration
│   └── package.json             # Frontend workspace dependencies
│
├── backend/                     # Server-side API layer, domain logic & integrations
│   ├── src/
│   │   ├── api/                 # Endpoint Route Handlers & Controllers
│   │   │   ├── ai/              # Receipt scanning, expense categorizer, GST extraction
│   │   │   ├── auth/            # Session, signup, login, password recovery
│   │   │   ├── dashboard/       # Financial stats, cash flow, category breakdowns
│   │   │   ├── expenses/        # Expense tracking, batch imports, summaries
│   │   │   ├── export/          # PDF invoice rendering, CSV GST & expense exports
│   │   │   ├── gst/             # GSTR-1, GSTR-3B, tax reconciliation, returns filing
│   │   │   ├── health/          # Service health and readiness probes
│   │   │   ├── invoices/        # Invoice CRUD, sequence counters, delivery triggers
│   │   │   ├── payments/        # Razorpay orders, webhooks, payment links
│   │   │   ├── receipts/        # File uploads, OCR pipeline, rescan queue
│   │   │   ├── reminders/       # Automated payment reminders (WhatsApp / Email)
│   │   │   └── webhooks/        # External payment and messaging webhooks
│   │   ├── services/            # Core business logic (ReceiptService, InvoiceService, AIService)
│   │   ├── lib/                 # Third-party SDK clients (Supabase, OpenAI, Razorpay, Resend)
│   │   ├── middleware/          # Server middlewares (Auth guard, error handler)
│   │   ├── schemas/             # Zod input/output request validation schemas
│   │   └── utils/               # HTTP response formatters and query builders
│   └── package.json             # Backend workspace dependencies
│
├── shared/                      # Universal contracts & domain models
│   ├── types/                   # Cross-boundary TypeScript interfaces (User, Invoice, Receipt, GST)
│   ├── constants/               # System constants (GST rates, categories, currencies)
│   └── package.json             # Shared module configuration
│
├── supabase/                    # Database migrations & seeds
│   ├── migrations/              # SQL schema migration files
│   └── seed.sql                 # Development seed data
│
├── package.json                 # Monorepo root workspace orchestrator
└── .gitignore                   # Universal monorepo ignore rules
```

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Setup
Copy the example environment file and set your credentials:
```bash
cp .env.example .env.local
```

Key environment variables:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
OPENAI_API_KEY=your_openai_key
RAZORPAY_KEY_ID=your_razorpay_key
RAZORPAY_KEY_SECRET=your_razorpay_secret
RESEND_API_KEY=your_resend_key
```

### 3. Development Commands

| Command | Action |
|---|---|
| `npm run dev` | Launch Next.js client development server (`http://localhost:3000`) |
| `npm run dev:frontend` | Explicitly launch the frontend workspace |
| `npm run dev:backend` | Typecheck and validate backend API & service logic |
| `npm run build` | Build production bundle for all workspaces |
| `npm run typecheck` | Run TypeScript validation across frontend and backend |
| `npm run lint` | Run ESLint across the codebase |

---

## 📚 Documentation

For in-depth domain specifications, refer to the [`docs/`](./docs) folder:
- [PRD (Product Requirements)](./docs/PRD.md)
- [TRD (Technical Requirements)](./docs/TRD.md)
- [Backend Architecture](./docs/BACKEND_ARCHITECTURE.md)
- [REST API Specification](./docs/API_SPECIFICATION.md)
- [PostgreSQL Database Schema](./docs/DATABASE_SCHEMA.md)
- [UI/UX & Design System](./docs/UI_UX_DESIGN.md)
- [Mermaid App Flow](./docs/APP_FLOW.md)
- [Component Structure](./docs/COMPONENT_STRUCTURE.md)
- [ASCII Wireframes](./docs/WIREFRAMES.md)

---

## 🛡️ Tech Stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Radix UI, Lucide Icons, Recharts, Zustand
- **Backend & APIs:** Next.js Server Route Handlers, Edge Middleware, Zod Validation, Supabase PostgreSQL, Redis
- **AI & Processing:** OpenAI GPT-4o, Tesseract.js OCR, PDF-Lib
- **Integrations:** Razorpay (Payments & Webhooks), Resend (Email Invoicing)
