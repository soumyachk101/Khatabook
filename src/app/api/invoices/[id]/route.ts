/**
 * GET /api/invoices/[id] — fetch single invoice
 * PATCH /api/invoices/[id] — update invoice
 * DELETE /api/invoices/[id] — cancel invoice (status -> cancelled)
 */
import { NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { updateInvoiceSchema } from "@/app/schemas";
import { ok, notFound, validationError, badRequest, internalError } from "@/app/lib/utils/response";
import { requireAuth } from "@/app/lib/middleware/auth";
import { withErrorHandler } from "@/app/middleware/error-handler";
import type { Invoice } from "@/app/types";

async function getHandler(
 request: Request,
 { params }: { params: { id: string } }
): Promise<NextResponse> {
 const user = await requireAuth(request);

 const { data, error } = await supabase()
 .from("invoices")
 .select("*")
 .eq("id", params.id)
 .eq("user_id", user.id)
 .maybeSingle();

 if (error || !data) return notFound("Invoice not found");
 return ok(data as Invoice);
}

async function patchHandler(
 request: Request,
 { params }: { params: { id: string } }
): Promise<NextResponse> {
 const user = await requireAuth(request);
 const body = await request.json().catch(() => null);
 if (!body) return badRequest("Invalid JSON body");

 const parsed = updateInvoiceSchema.safeParse(body);
 if (!parsed.success) {
 const details: Record<string, string[]> = {};
 for (const [field, errs] of Object.entries(parsed.error.flatten().fieldErrors)) {
 if (errs) details[field] = errs;
 }
 return validationError("Validation failed", details);
 }

 // If status is being set to cancelled, enforce that logic
 const updatePayload = { ...parsed.data };
 if (updatePayload.status === "cancelled") {
 updatePayload.status = "cancelled";
 }

 const { data, error } = await supabase()
 .from("invoices")
 .update(updatePayload)
 .eq("id", params.id)
 .eq("user_id", user.id)
 .select("*")
 .maybeSingle();

 if (error) return internalError(error.message);
 if (!data) return notFound("Invoice not found");

 return ok(data as Invoice);
}

async function deleteHandler(
 request: Request,
 { params }: { params: { id: string } }
): Promise<NextResponse> {
 const user = await requireAuth(request);

 const { data, error } = await supabase()
 .from("invoices")
 .update({ status: "cancelled", updated_at: new Date().toISOString() })
 .eq("id", params.id)
 .eq("user_id", user.id)
 .eq("status", "draft") // Only allow cancelling drafts
 .select("id")
 .maybeSingle();

 if (error) return internalError(error.message);
 if (!data) {
 // The invoice either doesn't exist, doesn't belong to the user, or is not in draft status
 return badRequest("Only draft invoices can be cancelled. Sent or paid invoices cannot be cancelled via this endpoint.");
 }

 return ok({ cancelled: true, id: data.id });
}

export const GET = withErrorHandler(getHandler);
export const PATCH = withErrorHandler(patchHandler);
export const DELETE = withErrorHandler(deleteHandler);
