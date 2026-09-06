/**
 * GET /api/gst/gstr1
 * Return GSTR-1 formatted entries for the given quarter.
 * Query params: business_id (required), financial_year, quarter
 */
import { NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { ok, badRequest, internalError } from "@/app/lib/utils/response";
import { requireAuth } from "@/app/lib/middleware/auth";
import { withErrorHandler } from "@/app/middleware/error-handler";
import type { GSTR1Entry } from "@/app/types";

const QUARTER_RANGES: Record<string, { start: string; end: string }> = {
 Q1: { start: "04-01", end: "06-30" },
 Q2: { start: "07-01", end: "09-30" },
 Q3: { start: "10-01", end: "12-31" },
 Q4: { start: "01-01", end: "03-31" },
};

function getQuarterDates(financialYear: string, quarter: string): { start: string; end: string } {
 const fyStartYear = parseInt(financialYear.slice(0, 4), 10);
 const fyEndYear = fyStartYear + 1;
 const range = QUARTER_RANGES[quarter];
 if (!range) throw new Error("Invalid quarter");

 let startYear: number, endYear: number;
 if (quarter === "Q4") {
 startYear = fyEndYear;
 endYear = fyEndYear;
 } else {
 startYear = fyStartYear;
 endYear = fyStartYear;
 }
 return { start: `${startYear}-${range.start}`, end: `${endYear}-${range.end}` };
}

async function handler(request: Request): Promise<NextResponse> {
 const user = await requireAuth(request);

 const url = new URL(request.url);
 const businessId = url.searchParams.get("business_id");
 const financialYear = url.searchParams.get("financial_year");
 const quarter = url.searchParams.get("quarter");

 if (!businessId) return badRequest("business_id is required");
 if (!financialYear) return badRequest("financial_year is required");
 if (!quarter || !["Q1", "Q2", "Q3", "Q4"].includes(quarter)) {
 return badRequest("quarter must be one of: Q1, Q2, Q3, Q4");
 }

 const { start, end } = getQuarterDates(financialYear, quarter);

 const { data: invoices, error } = await supabase()
 .from("invoices")
 .select("id, invoice_number, invoice_date, client_name, client_gstin, place_of_supply, grand_total, line_items, cgst_amount, sgst_amount, igst_amount, status")
 .eq("user_id", user.id)
 .eq("business_id", businessId)
 .gte("invoice_date", start)
 .lte("invoice_date", end);

 if (error) return internalError(error.message);

 // Map invoices to GSTR1 entries
 const entries: GSTR1Entry[] = (invoices || [])
 .filter((inv) => inv.status !== "cancelled" && inv.status !== "draft")
 .map((inv) => {
 const items = inv.line_items as Array<{ amount?: number; gst_rate?: number }> | null;
 const taxableValue = items?.reduce((s, li) => s + (li.amount || 0), 0) || 0;
 // Determine invoice type: B2B if client has GSTIN, B2C otherwise
 const hasClientGstin = !!inv.client_gstin;
 const invoiceType: GSTR1Entry["invoiceType"] = hasClientGstin
 ? "B2B"
 : taxableValue > 250000
 ? "B2CL"
 : "B2CS";

 // HSN code from first line item
 const hsnCode = items?.[0]?.hsn_code || null;

 return {
 invoiceNumber: inv.invoice_number,
 invoiceDate: inv.invoice_date,
 recipientGstin: inv.client_gstin || "",
 recipientName: inv.client_name,
 placeOfSupply: inv.place_of_supply,
 taxableValue: Math.round(taxableValue * 100) / 100,
 cgst: Math.round((inv.cgst_amount || 0) * 100) / 100,
 sgst: Math.round((inv.sgst_amount || 0) * 100) / 100,
 igst: Math.round((inv.igst_amount || 0) * 100) / 100,
 cess: 0,
 invoiceType,
 hsnCode,
 };
 });

 return ok({
 financial_year: financialYear,
 quarter,
 period: { from: start, to: end },
 entries,
 total_entries: entries.length,
 });
}

export const GET = withErrorHandler(handler);
