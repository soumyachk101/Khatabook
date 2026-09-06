import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { ok, unauthorized, internalError } from "@/app/lib/utils/response";

/**
 * GET /api/dashboard/monthly
 * Returns monthly revenue/expense/profit data.
 */
export async function GET(request: NextRequest) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const { searchParams } = new URL(request.url);
 const fromStr = searchParams.get("from") || getDefaultFrom();
 const toStr = searchParams.get("to") || new Date().toISOString().split("T")[0];

 const fromDate = new Date(fromStr);
 const toDate = new Date(toStr);

 // Build month keys
 const months: string[] = [];
 const current = new Date(fromDate.getFullYear(), fromDate.getMonth(), 1);
 while (current <= toDate) {
 months.push(current.toISOString().slice(0, 7));
 current.setMonth(current.getMonth() + 1);
 }

 // Fetch invoices
 const { data: invoices } = await supabase()
 .from("invoices")
 .select("invoice_date, grand_total, status")
 .eq("user_id", userId)
 .gte("invoice_date", fromStr)
 .lte("invoice_date", toStr)
 .not("status", "in", "('void','cancelled')");

 // Fetch expenses
 const { data: expenses } = await supabase()
 .from("expenses")
 .select("expense_date, amount")
 .eq("user_id", userId)
 .is("deleted_at", null)
 .gte("expense_date", fromStr)
 .lte("expense_date", toStr);

 // Group by month
 const monthData: Record<string, { revenue: number; expenses: number; invoices_count: number; receipts_count: number; gst_payable: number }> = {};

 for (const m of months) {
 monthData[m] = { revenue: 0, expenses: 0, invoices_count: 0, receipts_count: 0, gst_payable: 0 };
 }

 for (const inv of invoices || []) {
 const m = inv.invoice_date.slice(0, 7);
 if (monthData[m]) {
 if (inv.status === "paid") monthData[m].revenue += Number(inv.grand_total) || 0;
 monthData[m].invoices_count++;
 monthData[m].gst_payable += (Number(inv.cgst_amount) + Number(inv.sgst_amount) + Number(inv.igst_amount));
 }
 }

 for (const exp of expenses || []) {
 const m = exp.expense_date.slice(0, 7);
 if (monthData[m]) {
 monthData[m].expenses += Number(exp.amount) || 0;
 }
 }

 const result = months.map((month) => {
 const d = monthData[month];
 return {
 month,
 revenue: d.revenue,
 expenses: d.expenses,
 profit: d.revenue - d.expenses,
 invoices_count: d.invoices_count,
 receipts_count: d.receipts_count,
 gst_payable: d.gst_payable,
 };
 });

 const totals = result.reduce(
 (acc, r) => ({
 revenue: acc.revenue + r.revenue,
 expenses: acc.expenses + r.expenses,
 profit: acc.profit + r.profit,
 }),
 { revenue: 0, expenses: 0, profit: 0 }
 );

 return ok({ months: result, totals });
 } catch {
 return internalError("Failed to fetch monthly data");
 }
}

async function getUserFromRequest(request: NextRequest): Promise<string | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const { data } = await supabase().auth.getUser(authHeader.slice(7));
 return data.user?.id || null;
}

function getDefaultFrom() {
 const d = new Date();
 d.setMonth(d.getMonth() - 11);
 return d.toISOString().split("T")[0];
}
