// =============================================================================
// Khatabook AI — Sentry Server Configuration
// =============================================================================
// Initialize Sentry for the backend API service.

import * as Sentry from '@sentry/node';

const SENTRY_DSN = process.env.SENTRY_DSN;

if (SENTRY_DSN) {
 Sentry.init({
 dsn: SENTRY_DSN,
 environment: process.env.NODE_ENV || 'development',
 release: process.env.APP_VERSION || '1.0.0',

 // Sample 10% of transactions in production
 tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,

 // Performance tuning
 profilesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,

 // Filter out health-check noise
 ignoreErrors: [
 'Health check failed',
 /^Connection pool exhausted/,
 /^ECONNREFUSED/,
 ],

 // Tag transactions with route info
 beforeSendTransaction(event) {
 // Add custom tags
 event.tags = event.tags || {};
 event.tags.service = 'backend-api';
 return event;
 },

 beforeSend(event) {
 // Redact sensitive data from breadcrumbs
 if (event.breadcrumbs) {
 event.breadcrumbs = event.breadcrumbs.map(b => {
 if (b.data && b.data.body && b.data.body.password) {
 b.data.body.password = '[REDACTED]';
 }
 if (b.data && b.data.body && b.data.body.token) {
 b.data.body.token = '[REDACTED]';
 }
 return b;
 });
 }
 return event;
 },
 });
}

export { Sentry };
