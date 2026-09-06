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
 * GET /api/export/invoices/csv
 * Exports invoices as CSV.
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
 .from("invoices")
 .select("invoice_number, invoice_date, due_date, client_name, client_email, grand_total, status")
 .eq("user_id", userId)
 .order("invoice_date", { ascending: true });

 if (businessId) query = query.eq("business_id", businessId);
 if (from) query = query.gte("invoice_date", from);
 if (to) query = query.lte("invoice_date", to);

 const { data: invoices } = await query;

 if (!invoices || invoices.length === 0) {
 return new NextResponse("Invoice Number,Date,Due Date,Client,Email,Amount,Status\n", {
 headers: { "Content-Type": "text/csv", "Content-Disposition": "attachment; filename=invoices.csv" },
 });
 }

 const header = "Invoice Number,Date,Due Date,Client,Email,Amount,Status\n";
 const rows = invoices.map((i: any) =>
 `${i.invoice_number},${i.invoice_date},${i.due_date},"${i.client_name}",${i.client_email || ""},${i.grand_total},${i.status}`
 ).join("\n");

 return new NextResponse(header + rows, {
 headers: {
 "Content-Type": "text/csv",
 "Content-Disposition": "attachment; filename=invoices.csv",
 },
 });
 } catch {
 return internalError("Failed to export invoices");
 }
}
