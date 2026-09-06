import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { ok, notFound, unauthorized, internalError } from "@/app/lib/utils/response";

/**
 * GET /api/expenses/summary
 * Returns expense totals grouped by category.
 */
export async function GET(request: NextRequest) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const { searchParams } = new URL(request.url);
 const from = searchParams.get("from");
 const to = searchParams.get("to");
 const businessId = searchParams.get("business_id");

 let query = supabase()
 .from("expenses")
 .select("amount, category_id, categories(name)")
 .eq("user_id", userId)
 .is("deleted_at", null)
 .order("amount", { ascending: false });

 if (businessId) query = query.eq("business_id", businessId);
 if (from) query = query.gte("expense_date", from);
 if (to) query = query.lte("expense_date", to);

 const { data: expenses, error } = await query;

 if (error) {
 console.error("Expense summary error:", error);
 return internalError("Failed to fetch expense summary");
 }

 const byCategory: Record<string, number> = {};
 let total = 0;

 for (const exp of expenses || []) {
 const catName = (exp as any).categories?.name || "Uncategorized";
 byCategory[catName] = (byCategory[catName] || 0) + Number(exp.amount);
 total += Number(exp.amount);
 }

 return ok({
 total,
 by_category: byCategory,
 transaction_count: expenses?.length || 0,
 });
 } catch {
 return internalError("Failed to get expense summary");
 }
}

async function getUserFromRequest(request: NextRequest): Promise<string | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const { data } = await supabase().auth.getUser(authHeader.slice(7));
 return data.user?.id || null;
}
