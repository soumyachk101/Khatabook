/**
 * GET /api/auth/session
 * Return the current authenticated user from the access token.
 * POST /api/auth/session — refresh the session using the refresh_token.
 */
import { NextResponse } from "next/server";
import { supabaseServiceRole, supabase } from "@/app/lib/supabase";
import { ok, unauthorized, internalError } from "@/app/lib/utils/response";
import { withErrorHandler } from "@/app/middleware/error-handler";

async function getSession(request: Request) {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const token = authHeader.slice(7);

 // Verify the access token via the service-role client
 const { data, error } = await supabaseServiceRole().auth.getUser(token);
 if (error || !data?.user) return null;

 // Refresh the session data from the anon client to get profile info
 const { data: profile } = await supabase()
 .from("profiles")
 .select("full_name, preferred_language, onboarding_completed, subscription_plan")
 .eq("id", data.user.id)
 .maybeSingle();

 return {
 id: data.user.id,
 email: data.user.email,
 phone: data.user.phone,
 full_name: profile?.full_name ?? data.user.user_metadata?.full_name ?? null,
 preferred_language: profile?.preferred_language ?? "en",
 onboarding_completed: profile?.onboarding_completed ?? false,
 subscription_plan: profile?.subscription_plan ?? "free",
 };
}

async function getHandler(request: Request): Promise<NextResponse> {
 const user = await getSession(request);
 if (!user) return unauthorized();

 return ok({ user, authenticated: true });
}

async function refreshHandler(request: Request): Promise<NextResponse> {
 const body = await request.json().catch(() => null);
 if (!body?.refresh_token) {
 return unauthorized("Refresh token is required");
 }

 const { data, error } = await supabase().auth.refreshSession({
 refresh_token: body.refresh_token,
 });

 if (error || !data.session) {
 return unauthorized(error?.message ?? "Failed to refresh session");
 }

 const user = await getSession(request);
 if (!user) return unauthorized();

 return ok({
 session: {
 access_token: data.session.access_token,
 refresh_token: data.session.refresh_token,
 expires_at: data.session.expires_at,
 user,
 },
 });
}

export const GET = withErrorHandler(getHandler);
export const POST = withErrorHandler(refreshHandler);
