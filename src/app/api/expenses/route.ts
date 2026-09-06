import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { ok, notFound, unauthorized, internalError, validationError } from "@/app/lib/utils/response";
import { createExpenseSchema, updateExpenseSchema, listExpensesSchema } from "@/app/schemas";

async function getUserFromRequest(request: NextRequest): Promise<string | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const { data } = await supabase().auth.getUser(authHeader.slice(7));
 return data.user?.id || null;
}

// ---------------------------------------------------------------------------
// POST /api/expenses — create expense
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const body = await request.json();
 const parsed = createExpenseSchema.safeParse(body);

 if (!parsed.success) {
 return NextResponse.json(
 { success: false, data: null, error: { code: "VALIDATION_ERROR", message: parsed.error.errors[0]?.message || "Invalid request body", details: parsed.error.flatten().fieldErrors } },
 { status: 422 }
 );
 }

 const { business_id, ...rest } = parsed.data;

 // Verify business belongs to user
 const { data: business } = await supabase()
 .from("businesses")
 .select("id")
 .eq("id", business_id)
 .eq("owner_id", userId)
 .single();

 if (!business) return validationError("Invalid business ID", { business_id });

 const { data: expense, error } = await supabase()
 .from("expenses")
 .insert({
 user_id: userId,
 business_id,
 ...rest,
 })
 .select()
 .single();

 if (error) {
 console.error("Expense create error:", error);
 return internalError("Failed to create expense");
 }

 return ok(expense, 201);
 } catch {
 return internalError("Failed to create expense");
 }
}

// ---------------------------------------------------------------------------
// GET /api/expenses — list expenses
// ---------------------------------------------------------------------------

export async function GET(request: NextRequest) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const { searchParams } = new URL(request.url);

 const page = Number(searchParams.get("page") || "1");
 const limit = Math.min(Number(searchParams.get("limit") || "20"), 100);

 let query = supabase()
 .from("expenses")
 .select("*", { count: "exact" })
 .eq("user_id", userId)
 .is("deleted_at", null)
 .order("created_at", { ascending: false });

 const businessId = searchParams.get("business_id");
 if (businessId) query = query.eq("business_id", businessId);

 const from = searchParams.get("from");
 const to = searchParams.get("to");
 if (from) query = query.gte("expense_date", from);
 if (to) query = query.lte("expense_date", to);

 const categoryId = searchParams.get("category_id");
 if (categoryId) query = query.eq("category_id", categoryId);

 const tags = searchParams.get("tags");
 if (tags) query = query.contains("tags", tags.split(","));

 const fromIdx = (page - 1) * limit;
 const toIdx = fromIdx + limit - 1;

 const { data, error, count } = await query.range(fromIdx, toIdx);

 if (error) {
 console.error("Expense list error:", error);
 return internalError("Failed to fetch expenses");
 }

 return ok({
 items: data || [],
 pagination: { page, limit, total: count || 0, pages: Math.ceil((count || 0) / limit) || 1 },
 });
 } catch {
 return internalError("Failed to list expenses");
 }
}
