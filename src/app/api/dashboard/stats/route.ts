import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { ok, notFound, unauthorized, internalError } from "@/app/lib/utils/response";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function getUserFromRequest(request: NextRequest): Promise<string | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const { data } = await supabase().auth.getUser(authHeader.slice(7));
 return data.user?.id || null;
}

function getDefaultDateRange() {
 const now = new Date();
 const from = new Date(now.getFullYear(), now.getMonth(), 1);
 const to = new Date(now.getFullYear(), now.getMonth() + 1, 0);
 return {
 from: from.toISOString().split("T")[0],
 to: to.toISOString().split("T")[0],
 };
}

// ---------------------------------------------------------------------------
// GET /api/dashboard/stats
// ---------------------------------------------------------------------------

export async function GET(request: NextRequest) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const { from: rawFrom, to: rawTo, business_id: rawBusinessId } = Object.fromEntries(
 new URL(request.url).searchParams
 );
 const { from, to } = getDefaultDateRange();
 const businessId = rawBusinessId as string | undefined;

 // Revenue totals
 let invoiceQuery = supabase()
 .from("invoices")
 .select("grand_total, status")
 .eq("user_id", userId)
 .gte("invoice_date", rawFrom || from)
 .lte("invoice_date", rawTo || to);

 if (businessId) invoiceQuery = invoiceQuery.eq("business_id", businessId);

 const { data: invoices } = await invoiceQuery;

 let invoicedTotal = 0;
 let receivedTotal = 0;
 let pendingTotal = 0;
 let overdueTotal = 0;
 let paidCount = 0;
 let pendingCount = 0;
 let overdueCount = 0;
 let draftCount = 0;

 for (const inv of invoices || []) {
 const total = Number(inv.grand_total) || 0;
 invoicedTotal += total;
 if (inv.status === "paid") {
 receivedTotal += total;
 paidCount++;
 } else if (inv.status === "overdue") {
 overdueTotal += total;
 overdueCount++;
 } else if (inv.status === "sent" || inv.status === "partial") {
 pendingTotal += total;
 pendingCount++;
 } else if (inv.status === "draft") {
 draftCount++;
 }
 }

 // Payment totals
 let paymentQuery = supabase()
 .from("payments")
 .select("amount, status")
 .eq("user_id", userId)
 .gte("payment_date", rawFrom || from)
 .lte("payment_date", rawTo || to);

 if (businessId) paymentQuery = paymentQuery.eq("business_id", businessId);

 const { data: payments } = await paymentQuery;

 // Expense totals
 let expenseQuery = supabase()
 .from("expenses")
 .select("amount, category_id")
 .eq("user_id", userId)
 .is("deleted_at", null)
 .gte("expense_date", rawFrom || from)
 .lte("expense_date", rawTo || to);

 if (businessId) expenseQuery = expenseQuery.eq("business_id", businessId);

 const { data: expenses } = await expenseQuery;

 let expenseTotal = 0;
 const byCategory: Record<string, number> = {};

 for (const exp of expenses || []) {
 const amt = Number(exp.amount) || 0;
 expenseTotal += amt;
 if (exp.category_id) {
 const { data: cat } = await supabase().from("categories").select("name").eq("id", exp.category_id).single();
 byCategory[cat?.name || "Uncategorized"] = (byCategory[cat?.name || "Uncategorized"] || 0) + amt;
 }
 }

 // Receipt counts
 const { count: receiptCount } = await supabase()
 .from("receipts")
 .select("*", { count: "exact", head: true })
 .eq("user_id", userId)
 .gte("created_at", rawFrom || from)
 .lte("created_at", rawTo || to);

 const { count: pendingReviewCount } = await supabase()
 .from("receipts")
 .select("*", { count: "exact", head: true })
 .eq("user_id", userId)
 .eq("review_status", "pending_review");

 // GST calculations
 const outputTax = Number(invoices?.reduce((s, i: any) => s + (Number(i.cgst_amount) + Number(i.sgst_amount) + Number(i.igst_amount)), 0) || 0);
 const inputTax = Number(expenses?.reduce((s: any, e: any) => s + (Number(e.cgst_amount) + Number(e.sgst_amount) + Number(e.igst_amount)), 0) || 0);

 return ok({
 period: { from: rawFrom || from, to: rawTo || to },
 revenue: {
 total: receivedTotal,
 invoiced: invoicedTotal,
 received: receivedTotal,
 pending: pendingTotal,
 overdue: overdueTotal,
 },
 expenses: {
 total: expenseTotal,
 by_category: byCategory,
 },
 gst: {
 output_tax: outputTax,
 input_tax: inputTax,
 net_payable: outputTax - inputTax,
 itc_available: inputTax,
 },
 receipts: {
 scanned_this_month: receiptCount || 0,
 pending_review: pendingReviewCount || 0,
 },
 invoices: {
 total: invoices?.length || 0,
 paid: paidCount,
 pending: pendingCount,
 overdue: overdueCount,
 draft: draftCount,
 },
 cash_flow: {
 opening: 0,
 inflows: receivedTotal,
 outflows: expenseTotal,
 closing: receivedTotal - expenseTotal,
 },
 });
 } catch {
 return internalError("Failed to fetch dashboard stats");
 }
}
