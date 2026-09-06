import { supabase } from "../../../utils/supabase";
import { Response } from "express";
import { success, error, Errors } from "../../../utils/response";
import { signupSchema, loginSchema } from "../../../utils/validators";
import type { AuthenticatedRequest } from "../../../middleware/auth";
import { asyncHandler } from "../../../middleware/error-handler";

// -------------------------------------------------------
// POST /auth/signup
// -------------------------------------------------------
export const signup = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 const validated = signupSchema.parse(req.body);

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
 return error(res, 409, "DUPLICATE_RESOURCE", "Email already registered");
 }
 return error(res, 400, "VALIDATION_ERROR", authError.message);
 }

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

 return success(res, {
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
});

// -------------------------------------------------------
// POST /auth/login
// -------------------------------------------------------
export const login = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 const validated = loginSchema.parse(req.body);

 let authResponse;

 if (validated.email && validated.password) {
 authResponse = await supabase.auth.signInWithPassword({
 email: validated.email,
 password: validated.password,
 });
 } else if (validated.phone && validated.otp) {
 authResponse = await supabase.auth.verifyOtp({
 phone: validated.phone,
 token: validated.otp,
 type: "sms",
 });
 } else {
 return error(res, 422, "VALIDATION_ERROR", "Invalid credentials");
 }

 const { data, error: authError } = authResponse;

 if (authError || !data.user) {
 return error(res, 401, "AUTH_INVALID", "Invalid email or password");
 }

 const { data: profile } = await supabase
 .from("profiles")
 .select("*")
 .eq("id", data.user.id)
 .single();

 return success(res, {
 user: {
 id: data.user.id,
 email: data.user.email,
 phone: data.user.phone,
 name: profile?.full_name,
 },
 session: {
 access_token: data.session?.access_token,
 refresh_token: data.session?.refresh_token,
 expires_in: data.session?.expires_in,
 },
 profile: {
 onboarding_completed: profile?.onboarding_completed || false,
 plan: profile?.subscription_plan || "free",
 },
 });
});

// -------------------------------------------------------
// POST /auth/password/forgot
// -------------------------------------------------------
export const forgotPassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 const validated = { email: req.body.email }; // simple

 const { error: resetError } = await supabase.auth.resetPasswordForEmail(validated.email);

 if (resetError) {
 return error(res, 400, "VALIDATION_ERROR", resetError.message);
 }

 return success(res, { message: "Password reset email sent" });
});

// -------------------------------------------------------
// POST /auth/session
// -------------------------------------------------------
export const session = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 if (!req.user) {
 return error(res, 401, "AUTH_REQUIRED", "No active session");
 }

 const { data: profile } = await supabase
 .from("profiles")
 .select("*")
 .eq("id", req.user.id)
 .single();

 return success(res, {
 user: {
 id: req.user.id,
 email: req.user.email,
 phone: req.user.phone,
 name: profile?.full_name,
 },
 session: req.user,
 });
});

// -------------------------------------------------------
// GET /auth/me
// -------------------------------------------------------
export const me = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 if (!req.user) {
 return error(res, 401, "AUTH_REQUIRED", "Not authenticated");
 }

 const { data: profile, error } = await supabase
 .from("profiles")
 .select("*")
 .eq("id", req.user.id)
 .single();

 if (error || !profile) {
 return error(res, 404, "NOT_FOUND", "Profile not found");
 }

 return success(res, { profile });
});
