/**
 * GET /api/receipts — list receipts with filters & pagination
 * POST /api/receipts — create a manual receipt entry
 */
import { NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { listReceiptsSchema, updateReceiptSchema } from "@/app/schemas";
import { ok, badRequest, validationError, notFound, internalError } from "@/app/lib/utils/response";
import { buildListQuery, paginateQuery } from "@/app/lib/utils/query";
import { requireAuth, getBusinessId } from "@/app/lib/middleware/auth";
import { withErrorHandler } from "@/app/middleware/error-handler";
import type { Receipt } from "@/app/types";

/** GET */
async function getHandler(request: Request): Promise<NextResponse> {
 const user = await requireAuth(request);

 const url = new URL(request.url);
 const parsed = listReceiptsSchema.safeParse({
 ...Object.fromEntries(url.searchParams.entries()),
 business_id: url.searchParams.get("business_id") || undefined,
 });

 if (!parsed.success) {
 const details: Record<string, string[]> = {};
 for (const [field, errs] of Object.entries(parsed.error.flatten().fieldErrors)) {
 if (errs) details[field] = errs;
 }
 return validationError("Invalid query parameters", details);
 }

 const { business_id, page, limit, sort, order, from, to, ...restFilters } = parsed.data;
 const effectiveBusinessId = business_id || (await getBusinessId(request));
 if (!effectiveBusinessId) {
 return badRequest("business_id is required");
 }

 const filters = {
 ...restFilters,
 business_id: effectiveBusinessId,
 sort,
 order,
 from,
 to,
 };

 const baseQuery = buildListQuery<Receipt>(supabase(), "receipts", user.id, filters);
 const { items, total, pages } = await paginateQuery(baseQuery, page, limit);

 return ok({
 items,
 pagination: { page, limit, total, pages },
 });
}

/** POST — manual receipt */
async function postHandler(request: Request): Promise<NextResponse> {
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

 const businessId = body.business_id || (await getBusinessId(request));
 if (!businessId) {
 return badRequest("business_id is required");
 }

 const { data, error } = await supabase()
 .from("receipts")
 .insert({
 ...parsed.data,
 business_id: businessId,
 user_id: user.id,
 processing_status: "completed",
 processing_error: null,
 })
 .select("*")
 .single();

 if (error) return internalError(error.message);
 return ok(data, 201);
}

export const GET = withErrorHandler(getHandler);
export const POST = withErrorHandler(postHandler);
