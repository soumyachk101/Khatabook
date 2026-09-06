import { NextRequest, NextResponse } from "next/server";
import { ok, unauthorized, notFound, internalError } from "@/app/lib/utils/response";
import { supabase } from "@/app/lib/supabase";

async function getUserFromRequest(request: NextRequest): Promise<string | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const { data } = await supabase().auth.getUser(authHeader.slice(7));
 return data.user?.id || null;
}

export async function PATCH(
 request: NextRequest,
 { params }: { params: { id: string } }
) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const { id } = params;
 const body = await request.json();

 const { data: updated, error } = await supabase()
 .from("categories")
 .update(body)
 .eq("id", id)
 .eq("owner_id", userId)
 .eq("is_system_default", false)
 .select()
 .single();

 if (error) {
 if (error.code === "PGRST116") return notFound("Category not found");
 return internalError("Failed to update category");
 }

 return ok(updated);
 } catch {
 return internalError("Failed to update category");
 }
}

export async function DELETE(
 request: NextRequest,
 { params }: { params: { id: string } }
) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const { id } = params;

 // Check if system default
 const { data: cat } = await supabase()
 .from("categories")
 .select("is_system_default")
 .eq("id", id)
 .single();

 if (cat?.is_system_default) {
 return NextResponse.json(
 { success: false, data: null, error: { code: "FORBIDDEN", message: "Cannot delete system categories" } },
 { status: 403 }
 );
 }

 await supabase()
 .from("categories")
 .delete()
 .eq("id", id)
 .eq("owner_id", userId);

 return ok({ message: "Category deleted" });
 } catch {
 return internalError("Failed to delete category");
 }
}
