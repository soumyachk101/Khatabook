/**
 * POST /api/payments/create-order
 * Create a Razorpay order for an invoice payment.
 * Body: { invoice_id, amount, currency?: "INR" }
 */
import { NextResponse } from "next/server";
import { getRazorpay } from "@/app/lib/config/razorpay";
import { createOrderSchema } from "@/app/schemas";
import { ok, badRequest, notFound, internalError } from "@/app/lib/utils/response";
import { requireAuth } from "@/app/lib/middleware/auth";
import { withErrorHandler } from "@/app/middleware/error-handler";

async function handler(request: Request): Promise<NextResponse> {
 const user = await requireAuth(request);
 const body = await request.json().catch(() => null);
 if (!body) return badRequest("Invalid JSON body");

 const parsed = createOrderSchema.safeParse(body);
 if (!parsed.success) {
 const details: Record<string, string[]> = {};
 for (const [field, errs] of Object.entries(parsed.error.flatten().fieldErrors)) {
 if (errs) details[field] = errs;
 }
 return badRequest("Validation failed", details);
 }

 const { invoice_id, amount, currency } = parsed.data;

 // Verify the invoice exists and belongs to the user
 const { data: invoice, error: invError } = await supabase()
 .from("invoices")
 .select("id, invoice_number, grand_total, status")
 .eq("id", invoice_id)
 .eq("user_id", user.id)
 .maybeSingle();

 if (invError) return internalError(invError.message);
 if (!invoice) return notFound("Invoice not found");
 if (invoice.status === "cancelled" || invoice.status === "void") {
 return badRequest("Cannot accept payment for a cancelled invoice.");
 }

 // Create Razorpay order
 try {
 const razorpay = getRazorpay();
 const order = await razorpay.orders.create({
 amount: Math.round(amount * 100), // Razorpay uses paise
 currency: currency || "INR",
 receipt: invoice_id,
 notes: {
 invoice_id,
 invoice_number: invoice.invoice_number,
 user_id: user.id,
 },
 });

 return ok({
 order_id: order.id,
 amount: order.amount,
 currency: order.currency,
 status: order.status,
 key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
 invoice: {
 id: invoice.id,
 invoice_number: invoice.invoice_number,
 grand_total: invoice.grand_total,
 },
 });
 } catch (err) {
 console.error("Razorpay order creation error:", err);
 return internalError("Failed to create payment order. Please try again.");
 }
}

import { supabase } from "@/app/lib/supabase";

export const POST = withErrorHandler(handler);
