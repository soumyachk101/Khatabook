/**
 * POST /api/auth/login
 * Exchange email + password for a Supabase session (access/refresh tokens).
 */
import { NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { loginSchema } from "@/app/schemas";
import { ok, unauthorized, internalError, validationError } from "@/app/lib/utils/response";
import { withErrorHandler } from "@/app/middleware/error-handler";

async function handler(request: Request): Promise<NextResponse> {
 const body = await request.json().catch(() => null);
 if (!body) {
 return validationError("Invalid JSON body");
 }

 const parsed = loginSchema.safeParse(body);
 if (!parsed.success) {
 const details: Record<string, string[]> = {};
 for (const [field, errs] of Object.entries(parsed.error.flatten().fieldErrors)) {
 if (errs) details[field] = errs;
 }
 return validationError("Validation failed", details);
 }

 const { email, password } = parsed.data;

 const client = supabase();
 const { data, error } = await client.auth.signInWithPassword({
 email,
 password,
 });

 if (error || !data.session) {
 return unauthorized(error?.message ?? "Invalid email or password");
 }

 const { data: profile } = await client
 .from("profiles")
 .select("full_name, preferred_language, onboarding_completed")
 .eq("id", data.user.id)
 .maybeSingle();

 return ok({
 session: {
 access_token: data.session.access_token,
 refresh_token: data.session.refresh_token,
 expires_at: data.session.expires_at,
 user: {
 id: data.user.id,
 email: data.user.email,
 full_name: profile?.full_name ?? data.user.user_metadata?.full_name ?? null,
 preferred_language: profile?.preferred_language ?? "en",
 onboarding_completed: profile?.onboarding_completed ?? false,
 },
 },
 });
}

export const POST = withErrorHandler(handler);
