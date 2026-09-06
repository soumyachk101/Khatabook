/**
 * GET /api/gst/gstr3b
 * Return GSTR-3B summary (tax liability + ITC) for a given quarter.
 * Query params: business_id (required), financial_year, quarter
 */
import { NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { ok, badRequest, internalError } from "@/app/lib/utils/response";
import { requireAuth } from "@/app/lib/middleware/auth";
import { withErrorHandler } from "@/app/middleware/error-handler";
import type { GSTR3BSummary } from "@/app/types";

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

 const client = supabase();

 // Outward supplies (from invoices)
 const { data: invoices, error: invError } = await client
 .from("invoices")
 .select("cgst_amount, sgst_amount, igst_amount, grand_total, status")
 .eq("user_id", user.id)
 .eq("business_id", businessId)
 .gte("invoice_date", start)
 .lte("invoice_date", end);

 if (invError) return internalError(invError.message);

 // Inward supplies / ITC (from expenses with HSN)
 const { data: expenses, error: expError } = await client
 .from("expenses")
 .select("cgst_amount, sgst_amount, igst_amount, amount")
 .eq("user_id", user.id)
 .eq("business_id", businessId)
 .gte("expense_date", start)
 .lte("expense_date", end)
 .is("deleted_at", null);

 if (expError) return internalError(expError.message);

 // Aggregate
 let outwardTaxable = 0;
 let outwardCgst = 0;
 let outwardSgst = 0;
 let outwardIgst = 0;
 let outwardCess = 0;

 for (const inv of invoices || []) {
 if (inv.status === "cancelled" || inv.status === "draft") continue;
 outwardTaxable += inv.grand_total || 0;
 outwardCgst += inv.cgst_amount || 0;
 outwardSgst += inv.sgst_amount || 0;
 outwardIgst += inv.igst_amount || 0;
 }

 let inwardTaxable = 0;
 let inputCgst = 0;
 let inputSgst = 0;
 let inputIgst = 0;
 let inputCess = 0;

 for (const exp of expenses || []) {
 inwardTaxable += exp.amount || 0;
 inputCgst += exp.cgst_amount || 0;
 inputSgst += exp.sgst_amount || 0;
 inputIgst += exp.igst_amount || 0;
 }

 const netCgst = outwardCgst - inputCgst;
 const netSgst = outwardSgst - inputSgst;
 const netIgst = outwardIgst - inputIgst;
 const totalLiability = Math.max(0, netCgst + netSgst + netIgst);

 const summary: GSTR3BSummary = {
 outwardTaxable: Math.round(outwardTaxable * 100) / 100,
 outwardIgst: Math.round(outwardIgst * 100) / 100,
 outwardCess: Math.round(outwardCess * 100) / 100,
 inwardTaxable: Math.round(inwardTaxable * 100) / 100,
 inputCgst: Math.round(inputCgst * 100) / 100,
 inputSgst: Math.round(inputSgst * 100) / 100,
 inputIgst: Math.round(inputIgst * 100) / 100,
 inputCess: Math.round(inputCess * 100) / 100,
 netCgstLiability: Math.round(netCgst * 100) / 100,
 netSgstLiability: Math.round(netSgst * 100) / 100,
 netIgstLiability: Math.round(netIgst * 100) / 100,
 totalLiability: Math.round(totalLiability * 100) / 100,
 };

 return ok({
 ...summary,
 financial_year: financialYear,
 quarter,
 period: { from: start, to: end },
 });
}

export const GET = withErrorHandler(handler);
