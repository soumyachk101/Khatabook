/**
 * GET /api/receipts/[id] — fetch single receipt
 * PATCH /api/receipts/[id] — update receipt fields
 * DELETE /api/receipts/[id] — soft-delete receipt
 */
import { NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { updateReceiptSchema } from "@/app/schemas";
import { ok, notFound, validationError, badRequest, internalError } from "@/app/lib/utils/response";
import { requireAuth } from "@/app/lib/middleware/auth";
import { withErrorHandler } from "@/app/middleware/error-handler";
import type { Receipt } from "@/app/types";

async function getHandler(
 request: Request,
 { params }: { params: { id: string } }
): Promise<NextResponse> {
 const user = await requireAuth(request);

 const { data, error } = await supabase()
 .from("receipts")
 .select("*")
 .eq("id", params.id)
 .eq("user_id", user.id)
 .maybeSingle();

 if (error || !data) return notFound("Receipt not found");

 return ok(data as Receipt);
}

async function patchHandler(
 request: Request,
 { params }: { params: { id: string } }
): Promise<NextResponse> {
 const user = await requireAuth(request);
 const body = await request.json().catch(() => null);
 if (!body) return badRequest("Invalid JSON body");

 const parsed = updateReceiptSchema.safeParse(body);
 if (!parsed.success) {
 const details: Record<string, string[]> = {};
 for (const [field, errs] of Object.entries(parsed.error.flatten().fieldErrors)) {
 if (errs) details[field] = errs;
 }
 return validationError("Validation failed", details);
 }

 const { data, error } = await supabase()
 .from("receipts")
 .update(parsed.data)
 .eq("id", params.id)
 .eq("user_id", user.id)
 .select("*")
 .maybeSingle();

 if (error) return internalError(error.message);
 if (!data) return notFound("Receipt not found");

 return ok(data as Receipt);
}

async function deleteHandler(
 request: Request,
 { params }: { params: { id: string } }
): Promise<NextResponse> {
 const user = await requireAuth(request);

 const { error } = await supabase()
 .from("receipts")
 .update({ deleted_at: new Date().toISOString() })
 .eq("id", params.id)
 .eq("user_id", user.id);

 if (error) return internalError(error.message);
 return ok({ deleted: true });
}

export const GET = withErrorHandler(getHandler);
export const PATCH = withErrorHandler(patchHandler);
export const DELETE = withErrorHandler(deleteHandler);
