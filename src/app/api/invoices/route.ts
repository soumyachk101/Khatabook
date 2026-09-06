/**
 * GET /api/invoices — list invoices with filters & pagination
 * POST /api/invoices — create a new invoice
 */
import { NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { listInvoicesSchema, createInvoiceSchema } from "@/app/schemas";
import { ok, badRequest, validationError, notFound, internalError } from "@/app/lib/utils/response";
import { buildListQuery, paginateQuery } from "@/app/lib/utils/query";
import { requireAuth, getBusinessId } from "@/app/lib/middleware/auth";
import { withErrorHandler } from "@/app/middleware/error-handler";
import type { Invoice } from "@/app/types";

/** GET */
async function getHandler(request: Request): Promise<NextResponse> {
 const user = await requireAuth(request);

 const url = new URL(request.url);
 const parsed = listInvoicesSchema.safeParse({
 ...Object.fromEntries(url.searchParams.entries()),
 });

 if (!parsed.success) {
 const details: Record<string, string[]> = {};
 for (const [field, errs] of Object.entries(parsed.error.flatten().fieldErrors)) {
 if (errs) details[field] = errs;
 }
 return validationError("Invalid query parameters", details);
 }

 const {
 business_id,
 status,
 from,
 to,
 page,
 limit,
 sort,
 order,
 ...restFilters
 } = parsed.data;

 const effectiveBusinessId = business_id || (await getBusinessId(request));
 if (!effectiveBusinessId) {
 return badRequest("business_id is required");
 }

 // Build a slightly customized query for invoices
 let query = supabase()
 .from("invoices")
 .select("*", { count: "exact" })
 .eq("user_id", user.id)
 .eq("business_id", effectiveBusinessId);

 if (status) query = query.eq("status", status);

 if (from) query = query.gte("invoice_date", from);
 if (to) query = query.lte("invoice_date", to);

 // Search across client_name and invoice_number
 if (restFilters.search) {
 const search = restFilters.search;
 query = query.or(
 `client_name.ilike.%${search}%,invoice_number.ilike.%${search}%`
 );
 }

 const sortColumn = sort === "grand_total" ? "grand_total" : sort === "client_name" ? "client_name" : sort;
 query = query.order(sortColumn, { ascending: order === "asc" });

 const fromIdx = (page - 1) * limit;
 const toIdx = fromIdx + limit - 1;
 const { data, error, count } = await query.range(fromIdx, toIdx);

 if (error) return internalError(error.message);

 return ok({
 items: data || [],
 pagination: { page, limit, total: count || 0, pages: Math.ceil((count || 0) / limit) || 1 },
 });
}

/** POST */
async function postHandler(request: Request): Promise<NextResponse> {
 const user = await requireAuth(request);
 const body = await request.json().catch(() => null);
 if (!body) return badRequest("Invalid JSON body");

 const parsed = createInvoiceSchema.safeParse(body);
 if (!parsed.success) {
 const details: Record<string, string[]> = {};
 for (const [field, errs] of Object.entries(parsed.error.flatten().fieldErrors)) {
 if (errs) details[field] = errs;
 }
 return validationError("Validation failed", details);
 }

 const data = parsed.data;

 // Pass line items through as-is — the client supplies cgst/sgst/igst
 // breakdown at the invoice level via the schema. We map the flat item
 // fields into the JSONB shape the DB expects.
 const enrichedLineItems = data.line_items.map((item) => ({
 description: item.description,
 hsn_code: item.hsn_sac ?? null,
 quantity: item.quantity,
 unit: item.unit,
 unit_price: item.unit_price,
 discount_pct: item.discount_pct,
 gst_rate: item.gst_rate,
 amount: item.amount,
 cgst: 0,
 sgst: 0,
 igst: 0,
 total: item.amount,
 }));

 const { data: invoice, error } = await supabase()
 .from("invoices")
 .insert({
 ...data,
 line_items: enrichedLineItems,
 user_id: user.id,
 })
 .select("*")
 .single();

 if (error) return internalError(error.message);
 return ok(invoice as Invoice, 201);
}

export const GET = withErrorHandler(getHandler);
export const POST = withErrorHandler(postHandler);
