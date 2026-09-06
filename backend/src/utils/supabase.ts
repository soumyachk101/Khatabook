import { createClient, SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase client configuration
 * Uses service role key for server-side operations (bypasses RLS where needed)
 */
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
 console.warn(
 "Supabase credentials not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env"
 );
}

export const supabase: SupabaseClient = createClient(
 supabaseUrl || "https://placeholder.supabase.co",
 supabaseServiceRoleKey || "placeholder",
 {
 auth: {
 autoRefreshToken: false,
 persistSession: false,
 },
 }
);

export default supabase;
