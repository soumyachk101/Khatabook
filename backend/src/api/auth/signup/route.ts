import { supabase } from "../../../utils/supabase";
import { Errors, success, error } from "../../../utils/response";
import { signupSchema, loginSchema } from "../../../utils/validators";
import type { AuthenticatedRequest } from "../../../middleware/auth";
import { authMiddleware } from "../../../middleware/auth";
import { asyncHandler } from "../../../middleware/error-handler";
import { NextRequest } from "next/server";

// -------------------------------------------------------
// POST /auth/signup
// -------------------------------------------------------
export async function POST(request: NextRequest) {
 return authMiddleware(async (req: any) => {
 try {
 const body = await request.json();
 const validated = signupSchema.parse(body);

 const { data: authData, error: authError } = await supabase.auth.signUp({
 email: validated.email,
 password: validated.password,
 options: {
 data: {
 full_name: validated.name,
 phone: validated.phone,
 preferred_language: validated.language,
 },
 },
 });

 if (authError) {
 if (authError.message.includes("already registered")) {
 return error(req, 409, "DUPLICATE_RESOURCE", "Email already registered");
 }
 return error(req, 400, "VALIDATION_ERROR", authError.message);
 }

 // The profile is created automatically via trigger, but ensure it exists
 if (authData.user) {
 await supabase.from("profiles").upsert({
 id: authData.user.id,
 full_name: validated.name,
 phone: validated.phone,
 preferred_language: validated.language,
 email_verified: false,
 onboarding_completed: false,
 });
 }

 return success(req, {
 user: {
 id: authData.user?.id,
 email: authData.user?.email,
 name: validated.name,
 },
 session: authData.session ? {
 access_token: authData.session.access_token,
 refresh_token: authData.session.refresh_token,
 expires_in: authData.session.expires_in,
 } : null,
 profile: {
 onboarding_completed: false,
 plan: "free",
 },
 }, 201);
 } catch (err: any) {
 if (err.name === "ZodError") {
 return error(req, 422, "VALIDATION_ERROR", "Invalid input", { errors: err.errors });
 }
 console.error("Signup error:", err);
 return error(req, 500, "INTERNAL_ERROR", "Signup failed");
 }
 });
}