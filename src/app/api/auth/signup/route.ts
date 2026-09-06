import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { ok, unauthorized, validationError, conflict, internalError } from "@/app/lib/utils/response";
import { signupSchema } from "@/app/schemas";

/**
 * POST /api/auth/signup
 * Creates a new user account with email/password and profile.
 */
export async function POST(request: NextRequest) {
 try {
 const body = await request.json();

 const parsed = signupSchema.safeParse(body);
 if (!parsed.success) {
 return validationError(
 parsed.error.errors[0]?.message || "Validation failed",
 { errors: parsed.error.flatten().fieldErrors }
 );
 }

 const { email, password, name, phone, language } = parsed.data;

 // Create user via Supabase Auth
 const { data: authData, error: authError } = await supabase()
 .auth.signUp({
 email,
 password,
 options: {
 data: {
 full_name: name,
 phone,
 preferred_language: language,
 },
 },
 });

 if (authError) {
 if (authError.message?.toLowerCase().includes("already registered")) {
 return conflict("An account with this email already exists");
 }
 return internalError(authError.message);
 }

 if (!authData.user) {
 return internalError("Failed to create user");
 }

 // Profile is created via Supabase Auth trigger (recommended)
 // If not using triggers, insert manually:
 if (!authData.user.identities?.length) {
 // User may already exist — return appropriate response
 const { data: existingProfile } = await supabase()
 .from("profiles")
 .select("id, onboarding_completed")
 .eq("id", authData.user.id)
 .single();

 if (existingProfile) {
 return conflict("An account with this email already exists");
 }
 }

 return ok({
 user: {
 id: authData.user.id,
 email: authData.user.email,
 name: parsed.data.name,
 },
 session: {
 access_token: authData.session?.access_token || "",
 refresh_token: authData.session?.refresh_token || "",
 expires_in: authData.session?.expires_in || 3600,
 },
 profile: {
 onboarding_completed: false,
 plan: "free",
 },
 });
 } catch {
 return internalError("Failed to process signup request");
 }
}
