import { NextRequest, NextResponse } from "next/server";
import { ok, unauthorized, internalError, validationError } from "@/app/lib/utils/response";
import { supabase } from "@/app/lib/supabase";

async function getUserFromRequest(request: NextRequest): Promise<string | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const { data } = await supabase().auth.getUser(authHeader.slice(7));
 return data.user?.id || null;
}

export async function GET(request: NextRequest) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const { searchParams } = new URL(request.url);
 const type = searchParams.get("type");

 let query = supabase()
 .from("categories")
 .select("*")
 .or(`owner_id.eq.${userId},is_system_default.eq.true`)
 .eq("is_active", true)
 .order("name");

 if (type) query = query.eq("type", type);

 const { data } = await query;

 const income = (data || []).filter((c: any) => c.type === "income");
 const expense = (data || []).filter((c: any) => c.type === "expense");

 return ok({ income, expense });
 } catch {
 return internalError("Failed to fetch categories");
 }
}
