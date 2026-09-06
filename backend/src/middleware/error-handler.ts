/**
 * Global error handler for Next.js API routes.
 * Catches unhandled errors and returns a consistent envelope.
 */
import { type NextResponse } from "next/server";
import { internalError } from "@/app/lib/utils/response";

export function withErrorHandler<T extends unknown[], R>(
 handler: (...args: T) => Promise<NextResponse<R>>
) {
 return async (...args: T): Promise<NextResponse<R>> => {
 try {
 return await handler(...args);
 } catch (err) {
 console.error("Unhandled API error:", err);
 return internalError(err instanceof Error ? err.message : "Internal server error") as NextResponse<R>;
 }
 };
}
