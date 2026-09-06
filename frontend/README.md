# Khatabook AI — Frontend

> Next.js 14 client application — the web interface for Khatabook AI.

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS 3.4 + shadcn/ui
- **State:** Zustand (client), TanStack Query (server)
- **Forms:** React Hook Form + Zod
- **i18n:** next-intl (English + Hindi)

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server on `http://localhost:3000` |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | TypeScript validation |

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your values.

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_...
SENTRY_DSN=https://...
NEXT_PUBLIC_POSTHOG_KEY=...
```

## Deployment

This app is deployed on **Vercel**. See root `README.md` for deployment instructions.

## Folder Structure

```
frontend/
├── src/
│ ├── app/ # App Router pages & layouts
│ │ ├── (auth)/ # Login, Signup, Forgot Password
│ │ └── (dashboard)/ # Main app workspace
│ ├── components/
│ │ ├── ui/ # shadcn/ui components
│ │ ├── layout/ # Sidebar, Navbar, DashboardShell
│ │ └── features/ # Receipt scanner, Invoice builder, etc.
│ ├── store/ # Zustand stores
│ ├── hooks/ # Custom React hooks
│ ├── lib/ # Supabase client, utilities, monitoring
│ └── types/ # TypeScript types
├── public/ # Static assets
├── package.json
├── next.config.mjs
├── tailwind.config.ts
└── tsconfig.json
```
