// =============================================================================
// Khatabook AI — Sentry Client Configuration
// =============================================================================
// Initialize Sentry error tracking for the Next.js frontend.

import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

// Only initialize in production or when DSN is explicitly set
if (SENTRY_DSN && process.env.NODE_ENV !== 'test') {
 Sentry.init({
 dsn: SENTRY_DSN,
 enabled: process.env.NODE_ENV === 'production',
 environment: process.env.NODE_ENV || 'development',

 // Performance Monitoring
 tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
 replaysSessionSampleRate: 0.1,
 replaysOnErrorSampleRate: 1.0,

 // Release tracking (set via CI/CD)
 release: process.env.NEXT_PUBLIC_APP_VERSION,

 // Filter out common noise
 ignoreErrors: [
 'ResizeObserver loop limit exceeded',
 'Non-Error promise rejection captured',
 'Loading chunk \\d+ failed',
 ],
 });

 // Integrate with Clerk for user context
 export async function setSentryUser(userId: string, email?: string, plan?: string) {
 Sentry.setUser({
 id: userId,
 email,
 extras: { plan },
 });
 }

 export async function clearSentryUser() {
 Sentry.setUser(null);
 }
}

// Re-export for use in error-boundary and instrumentation
export { Sentry };
