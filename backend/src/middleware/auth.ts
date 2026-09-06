import { Request, Response, NextFunction } from "express";
import { supabase } from "../utils/supabase";
import { AuthenticatedUser } from "../types";

/**
 * Extended Express Request type with authenticated user
 */
export interface AuthenticatedRequest extends Request {
 user?: AuthenticatedUser;
}

/**
 * Verifies the Supabase JWT token from the Authorization header.
 * Attaches the user profile to req.user.
 */
export async function authMiddleware(
 req: AuthenticatedRequest,
 res: Response,
 next: NextFunction
): Promise<void> {
 try {
 const authHeader = req.headers.authorization;
 if (!authHeader || !authHeader.startsWith("Bearer ")) {
 res.status(401).json({
 success: false,
 error: {
 code: "AUTH_REQUIRED",
 message: "Missing or invalid Authorization header",
 details: {},
 },
 });
 return;
 }

 const accessToken = authHeader.replace("Bearer ", "").trim();

 const {
 data: { user },
 error: authError,
 } = await supabase.auth.getUser(accessToken);

 if (authError || !user) {
 res.status(401).json({
 success: false,
 error: {
 code: "AUTH_INVALID",
 message: "Invalid or expired token",
 details: {},
 },
 });
 return;
 }

 // Fetch the user's profile
 const { data: profile, error: profileError } = await supabase
 .from("profiles")
 .select("*")
 .eq("id", user.id)
 .single();

 if (profileError || !profile) {
 res.status(401).json({
 success: false,
 error: {
 code: "AUTH_INVALID",
 message: "User profile not found",
 details: {},
 },
 });
 return;
 }

 req.user = {
 id: user.id,
 email: user.email || undefined,
 phone: user.phone || undefined,
 full_name: profile.full_name,
 plan: profile.subscription_plan as AuthenticatedUser["plan"],
 };

 next();
 } catch (err) {
 console.error("Auth middleware error:", err);
 res.status(500).json({
 success: false,
 error: {
 code: "INTERNAL_ERROR",
 message: "Authentication failed due to server error",
 details: {},
 },
 });
 return;
 }
}

/**
 * Optional auth: attaches user if token is present, but does not block.
 */
export async function optionalAuth(
 req: AuthenticatedRequest,
 res: Response,
 next: NextFunction
): Promise<void> {
 const authHeader = req.headers.authorization;
 if (!authHeader || !authHeader.startsWith("Bearer ")) {
 next();
 return;
 }

 try {
 const accessToken = authHeader.replace("Bearer ", "").trim();
 const { data: { user } } = await supabase.auth.getUser(accessToken);
 if (user) {
 const { data: profile } = await supabase
 .from("profiles")
 .select("*")
 .eq("id", user.id)
 .single();
 if (profile) {
 req.user = {
 id: user.id,
 email: user.email || undefined,
 phone: user.phone || undefined,
 full_name: profile.full_name,
 plan: profile.subscription_plan as AuthenticatedUser["plan"],
 };
 }
 }
 } catch {
 // Silently continue without user context
 }
 next();
}
