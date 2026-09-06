import { NextRequest, NextResponse } from "next/server";
import { ok, unauthorized, notFound, internalError } from "@/app/lib/utils/response";
import { supabase } from "@/app/lib/supabase";

async function getUserFromRequest(request: NextRequest): Promise<string | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const { data } = await supabase().auth.getUser(authHeader.slice(7));
 return data.user?.id || null;
}

export async function GET(
 request: NextRequest,
 { params }: { params: { id: string } }
) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const { data: expense, error } = await supabase()
 .from("expenses")
 .select("*")
 .eq("id", params.id)
 .eq("user_id", userId)
 .single();

 if (error || !expense) return notFound("Expense not found");
 return ok(expense);
 } catch {
 return internalError("Failed to fetch expense");
 }
}

export async function PATCH(
 request: NextRequest,
 { params }: { params: { id: string } }
) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const body = await request.json();
 const { data: updated, error } = await supabase()
 .from("expenses")
 .update(body)
 .eq("id", params.id)
 .eq("user_id", userId)
 .select()
 .single();

 if (error) {
 if (error.code === "PGRST116") return notFound("Expense not found");
 return internalError("Failed to update expense");
 }

 return ok(updated);
 } catch {
 return internalError("Failed to update expense");
 }
}

export async function DELETE(
 request: NextRequest,
 { params }: { params: { id: string } }
) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 // Soft delete
 const { error } = await supabase()
 .from("expenses")
 .update({ deleted_at: new Date().toISOString() })
 .eq("id", params.id)
 .eq("user_id", userId);

 if (error) return internalError("Failed to delete expense");

 return ok({ message: "Expense deleted" });
 } catch {
 return internalError("Failed to delete expense");
 }
}
