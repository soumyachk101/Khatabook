/**
 * Authentication helpers for Next.js API routes.
 * Uses Supabase Auth session validation via the Authorization: Bearer token.
 */
import { supabase, supabaseServiceRole } from "@/app/lib/supabase";

export interface AuthenticatedUser {
 id: string;
 email: string | null;
 phone: string | null;
 full_name: string | null;
}

/**
 * Extract and verify the Supabase session from an incoming request.
 * Returns the authenticated user or null if no valid session.
 */
export async function getAuthenticatedUser(
 request: Request
): Promise<AuthenticatedUser | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) {
 return null;
 }

 const accessToken = authHeader.slice(7);

 // Use service-role client to verify the token (bypasses RLS for user lookup)
 const client = supabaseServiceRole();
 const { data, error } = await client.auth.getUser(accessToken);

 if (error || !data?.user) {
 return null;
 }

 return {
 id: data.user.id,
 email: data.user.email,
 phone: data.user.phone,
 full_name: data.user.user_metadata?.full_name ?? null,
 };
}

/**
 * Require authentication — throws a Response if not authenticated.
 * Useful as a guard at the top of route handlers.
 */
export async function requireAuth(request: Request): Promise<AuthenticatedUser> {
 const user = await getAuthenticatedUser(request);
 if (!user) {
 throw new Response(JSON.stringify({ success: false, data: null, error: { code: "UNAUTHORIZED", message: "Authentication required" } }), {
 status: 401,
 headers: { "Content-Type": "application/json" },
 });
 }
 return user;
}

/**
 * Extract the business_id from request — from JSON body for POST/PATCH,
 * or from query params for GET.
 */
export async function getBusinessId(request: Request): Promise<string | null> {
 const url = new URL(request.url);

 // Check query param first
 const qp = url.searchParams.get("business_id");
 if (qp) return qp;

 // Then try JSON body
 try {
 const body = await request.json().catch(() => ({}));
 if (body.business_id && typeof body.business_id === "string") return body.business_id;
 } catch {
 // ignore
 }

 return null;
}
