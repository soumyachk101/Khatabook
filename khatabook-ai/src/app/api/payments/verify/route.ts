import { NextRequest, NextResponse } from "next/server";
import { ok, unauthorized, notFound, internalError } from "@/app/lib/utils/response";
import { verifyRazorpaySignature, getRazorpay } from "@/app/lib/config/razorpay";
import { supabase } from "@/app/lib/supabase";

async function getUserFromRequest(request: NextRequest): Promise<string | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const { data } = await supabase().auth.getUser(authHeader.slice(7));
 return data.user?.id || null;
}

/**
 * POST /api/payments/verify
 * Verifies a Razorpay payment signature and marks the invoice as paid.
 */
export async function POST(request: NextRequest) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const body = await request.json();
 const { invoice_id, razorpay_payment_id, razorpay_order_id, razorpay_signature } = body;

 if (!invoice_id || !razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
 return NextResponse.json(
 { success: false, data: null, error: { code: "VALIDATION_ERROR", message: "All payment verification fields are required" } },
 { status: 422 }
 );
 }

 // Verify signature
 const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
 if (!webhookSecret) {
 return internalError("Razorpay webhook secret not configured");
 }

 const isValid = verifyRazorpaySignature(
 `${razorpay_order_id}|${razorpay_payment_id}`,
 razorpay_signature,
 webhookSecret
 );

 if (!isValid) {
 return NextResponse.json(
 { success: false, data: null, error: { code: "AUTH_INVALID", message: "Invalid payment signature" } },
 { status: 401 }
 );
 }

 // Verify invoice
 const { data: invoice } = await supabase()
 .from("invoices")
 .select("*")
 .eq("id", invoice_id)
 .eq("user_id", userId)
 .single();

 if (!invoice) return notFound("Invoice not found");

 // Create payment record
 const { data: payment } = await supabase()
 .from("payments")
 .insert({
 user_id: userId,
 business_id: invoice.business_id,
 invoice_id,
 amount: Number(invoice.grand_total),
 currency: "INR",
 payment_method: "razorpay",
 reference_number: razorpay_payment_id,
 payment_date: new Date().toISOString().split("T")[0],
 status: "completed",
 })
 .select()
 .single();

 // Update invoice status
 await supabase()
 .from("invoices")
 .update({ status: "paid" })
 .eq("id", invoice_id);

 return ok({
 payment,
 message: "Payment verified and invoice marked as paid",
 });
 } catch (err) {
 console.error("Payment verify error:", err);
 return internalError("Failed to verify payment");
 }
}
