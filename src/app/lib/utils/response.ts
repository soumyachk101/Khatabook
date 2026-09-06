/**
 * Standardized JSON response helpers for API routes.
 */
import { type NextResponse } from "next/server";

export function ok<T>(data: T, status = 200): NextResponse {
 return NextResponse.json({ success: true, data, error: null }, { status });
}

export function fail(code: string, message: string, status = 400, details?: Record<string, unknown>) {
 return NextResponse.json(
 { success: false, data: null, error: { code, message, details } },
 { status }
 );
}

export function notFound(message = "Resource not found") {
 return fail("NOT_FOUND", message, 404);
}

export function unauthorized(message = "Authentication required") {
 return fail("AUTH_REQUIRED", message, 401);
}

export function forbidden(message = "Insufficient permissions") {
 return fail("FORBIDDEN", message, 403);
}

export function validationError(message: string, details?: Record<string, unknown>) {
 return fail("VALIDATION_ERROR", message, 422, details);
}

export function conflict(message: string) {
 return fail("DUPLICATE_RESOURCE", message, 409);
}

export function internalError(message = "Internal server error") {
 return fail("INTERNAL_ERROR", message, 500);
}

export function rateLimited(message = "Rate limit exceeded") {
 return fail("RATE_LIMIT_EXCEEDED", message, 429);
}

export function badRequest(message: string, details?: Record<string, unknown>) {
 return fail("VALIDATION_ERROR", message, 400, details);
}
