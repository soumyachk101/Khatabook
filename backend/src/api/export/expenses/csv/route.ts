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
 * GET /api/export/expenses/csv
 * Exports expenses as CSV for a date range.
 */
export async function GET(request: NextRequest) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const { searchParams } = new URL(request.url);
 const from = searchParams.get("from");
 const to = searchParams.get("to");
 const businessId = searchParams.get("business_id");

 let query = supabase()
 .from("expenses")
 .select("expense_date, amount, description, payment_method, vendor_name, gst_applicable, gst_rate")
 .eq("user_id", userId)
 .is("deleted_at", null)
 .order("expense_date", { ascending: true });

 if (businessId) query = query.eq("business_id", businessId);
 if (from) query = query.gte("expense_date", from);
 if (to) query = query.lte("expense_date", to);

 const { data: expenses } = await query;

 if (!expenses || expenses.length === 0) {
 return new NextResponse("Date,Category,Description,Amount,Payment Method,Vendor,GST Available", {
 headers: { "Content-Type": "text/csv", "Content-Disposition": "attachment; filename=expenses.csv" },
 });
 }

 const header = "Date,Description,Amount,Payment Method,Vendor,GST Applicable,GST Rate\n";
 const rows = expenses.map((e: any) =>
 `${e.expense_date},"${e.description}",${e.amount},${e.payment_method || ""},${e.vendor_name || ""},${e.gst_applicable},${e.gst_rate}`
 ).join("\n");

 const csv = header + rows;

 return new NextResponse(csv, {
 headers: {
 "Content-Type": "text/csv",
 "Content-Disposition": "attachment; filename=expenses.csv",
 },
 });
 } catch {
 return internalError("Failed to export expenses");
 }
}
