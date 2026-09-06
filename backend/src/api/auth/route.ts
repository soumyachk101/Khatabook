import { Router, Response } from "express";
import { supabase } from "../../utils/supabase";
import { success, error, Errors } from "../../utils/response";
import { signupSchema, loginSchema, forgotPasswordSchema } from "../../utils/validators";
import type { AuthenticatedRequest } from "../../middleware/auth";
import { authMiddleware } from "../../middleware/auth";
import { asyncHandler } from "../../middleware/error-handler";

const router = Router();

// -------------------------------------------------------
// POST /auth/signup
// -------------------------------------------------------
router.post(
 "/signup",
 asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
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
 })
);

// -------------------------------------------------------
// POST /auth/login
// -------------------------------------------------------
router.post(
 "/login",
 asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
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
 return error(res, 422, "VALIDATION_ERROR", "Provide email+password or phone+OTP");
 }

 const { data, error: authError } = authResponse as any;

 if (authError || !data?.user) {
 return error(res, 401, "AUTH_INVALID", "Invalid credentials");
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
 name: (profile as any)?.full_name,
 },
 session: data.session ? {
 access_token: data.session.access_token,
 refresh_token: data.session.refresh_token,
 expires_in: data.session.expires_in,
 } : null,
 profile: {
 onboarding_completed: (profile as any)?.onboarding_completed || false,
 plan: (profile as any)?.subscription_plan || "free",
 },
 });
 })
);

// -------------------------------------------------------
// POST /auth/password/forgot
// -------------------------------------------------------
router.post(
 "/forgot-password",
 asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 const { email } = req.body;
 if (!email) return error(res, 422, "VALIDATION_ERROR", "Email is required");

 const { error: resetError } = await supabase.auth.resetPasswordForEmail(email);
 if (resetError) {
 return error(res, 400, "VALIDATION_ERROR", resetError.message);
 }
 return success(res, { message: "Password reset email sent" });
 })
);

// -------------------------------------------------------
// GET /auth/session
// -------------------------------------------------------
router.get(
 "/session",
 authMiddleware,
 asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 if (!req.user) {
 return error(res, 401, "AUTH_REQUIRED", "No active session");
 }
 return success(res, { user: req.user });
 })
);

// -------------------------------------------------------
// GET /auth/me
// -------------------------------------------------------
router.get(
 "/me",
 authMiddleware,
 asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 const { data: profile, error } = await supabase
 .from("profiles")
 .select("*")
 .eq("id", req.user!.id)
 .single();

 if (error || !profile) {
 return error(res, 404, "NOT_FOUND", "Profile not found");
 }
 return success(res, { profile });
 })
);

export default router;
