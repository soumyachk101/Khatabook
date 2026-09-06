import { NextRequest, NextResponse } from "next/server";
import { ok, unauthorized, internalError } from "@/app/lib/utils/response";
import { supabase } from "@/app/lib/supabase";

async function getUserFromRequest(request: NextRequest): Promise<string | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const { data } = await supabase().auth.getUser(authHeader.slice(7));
 return data.user?.id || null;
}

/**
 * GET /api/export/gst/[id]/csv
 * Exports a GST return as CSV.
 */
export async function GET(
 request: NextRequest,
 { params }: { params: { id: string } }
) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const { data: gstReturn } = await supabase()
 .from("gst_returns")
 .select("*")
 .eq("id", params.id)
 .single();

 if (!gstReturn) return new NextResponse("", { status: 404 });

 const rows = [
 "Financial Year,Quarter,Total Taxable Value,Total CGST,Total SGST,Total IGST,Input CGST,Input SGST,Input IGST,Net CGST,Net SGST,Net IGST,Total Liability,Filing Status",
 `${gstReturn.financial_year},${gstReturn.quarter},${gstReturn.total_taxable_value},${gstReturn.total_cgst},${gstReturn.total_sgst},${gstReturn.total_igst},${gstReturn.input_cgst},${gstReturn.input_sgst},${gstReturn.input_igst},${gstReturn.net_cgst},${gstReturn.net_sgst},${gstReturn.net_igst},${gstReturn.gstr3b_total_liability},${gstReturn.filing_status}`,
 ].join("\n");

 return new NextResponse(rows, {
 headers: {
 "Content-Type": "text/csv",
 "Content-Disposition": `attachment; filename=gst-return-${params.id}.csv`,
 },
 });
 } catch {
 return internalError("Failed to export GST return");
 }
}
