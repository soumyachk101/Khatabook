import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { ok, unauthorized, internalError } from "@/app/lib/utils/response";

/**
 * GET /api/dashboard/categories
 * Returns expense/income breakdown by category.
 */
export async function GET(request: NextRequest) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const { searchParams } = new URL(request.url);
 const type = searchParams.get("type") || "expense";
 const from = searchParams.get("from");
 const to = searchParams.get("to");
 const businessId = searchParams.get("business_id");

 // For expenses
 let query = supabase()
 .from("expenses")
 .select("amount, category_id, categories(name)")
 .eq("user_id", userId)
 .is("deleted_at", null);

 if (businessId) query = query.eq("business_id", businessId);
 if (from) query = query.gte("expense_date", from);
 if (to) query = query.lte("expense_date", to);

 const { data: expenses } = await query;

 const byCategory: Record<string, { amount: number; count: number }> = {};
 let total = 0;

 for (const exp of expenses || []) {
 const catName = (exp as any).categories?.name || "Uncategorized";
 if (!byCategory[catName]) byCategory[catName] = { amount: 0, count: 0 };
 byCategory[catName].amount += Number(exp.amount);
 byCategory[catName].count++;
 total += Number(exp.amount);
 }

 const categories = Object.entries(byCategory)
 .map(([name, data]) => ({
 name,
 amount: data.amount,
 percentage: total > 0 ? parseFloat(((data.amount / total) * 100).toFixed(1)) : 0,
 transaction_count: data.count,
 }))
 .sort((a, b) => b.amount - a.amount);

 return ok({ categories, total });
 } catch {
 return internalError("Failed to fetch category breakdown");
 }
}

async function getUserFromRequest(request: NextRequest): Promise<string | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const { data } = await supabase().auth.getUser(authHeader.slice(7));
 return data.user?.id || null;
}
