/**
 * POST /api/auth/forgot-password
 * Request a password-reset email via Supabase Auth.
 */
import { NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { forgotPasswordSchema } from "@/app/schemas";
import { ok, validationError, internalError } from "@/app/lib/utils/response";
import { withErrorHandler } from "@/app/middleware/error-handler";

async function handler(request: Request): Promise<NextResponse> {
 const body = await request.json().catch(() => null);
 if (!body) {
 return validationError("Invalid JSON body");
 }

 const parsed = forgotPasswordSchema.safeParse(body);
 if (!parsed.success) {
 const details: Record<string, string[]> = {};
 for (const [field, errs] of Object.entries(parsed.error.flatten().fieldErrors)) {
 if (errs) details[field] = errs;
 }
 return validationError("Validation failed", details);
 }

 const { email } = parsed.data;

 // Supabase sends the password-reset email to the user
 const { error } = await supabase().auth.resetPasswordForEmail(email, {
 redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password`,
 });

 if (error) {
 return internalError(error.message || "Failed to send reset email");
 }

 return ok({
 message: "If an account exists with that email, a password-reset link has been sent.",
 });
}

export const POST = withErrorHandler(handler);
