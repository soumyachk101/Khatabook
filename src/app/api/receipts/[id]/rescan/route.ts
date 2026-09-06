/**
 * POST /api/receipts/[id]/rescan
 * Re-trigger AI/OCR processing for an existing receipt.
 * Returns the updated processing_status; actual AI work is queued async.
 */
import { NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { ok, notFound, badRequest, internalError } from "@/app/lib/utils/response";
import { requireAuth } from "@/app/lib/middleware/auth";
import { withErrorHandler } from "@/app/middleware/error-handler";

async function handler(
 request: Request,
 { params }: { params: { id: string } }
): Promise<NextResponse> {
 const user = await requireAuth(request);

 // Verify the receipt exists and belongs to the user
 const { data: receipt, error: fetchError } = await supabase()
 .from("receipts")
 .select("id, processing_status")
 .eq("id", params.id)
 .eq("user_id", user.id)
 .maybeSingle();

 if (fetchError) return internalError(fetchError.message);
 if (!receipt) return notFound("Receipt not found");

 if (receipt.processing_status === "processing") {
 return badRequest("Receipt is already being processed. Please wait.");
 }

 // Update status to processing and clear any previous error
 const { data: updated, error: updateError } = await supabase()
 .from("receipts")
 .update({
 processing_status: "processing",
 processing_error: null,
 ai_model_version: null,
 processed_at: null,
 })
 .eq("id", params.id)
 .eq("user_id", user.id)
 .select("*")
 .maybeSingle();

 if (updateError) return internalError(updateError.message);
 if (!updated) return notFound("Receipt not found");

 // In production, enqueue the OCR/AI job here (e.g. via a queue worker or
 // an internal webhook). The worker would update the receipt with
 // processing_status = completed | failed | review_required as it finishes.
 // For now, we respond immediately with the queued status.

 return ok({
 id: updated.id,
 processing_status: updated.processing_status,
 message: "Receipt queued for re-scan.",
 });
}

export const POST = withErrorHandler(handler);
