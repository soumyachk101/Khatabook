import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { ok, unauthorized, internalError, validationError } from "@/app/lib/utils/response";
import { createPaymentLinkSchema } from "@/app/schemas";

async function getUserFromRequest(request: NextRequest): Promise<string | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const { data } = await supabase().auth.getUser(authHeader.slice(7));
 return data.user?.id || null;
}

/**
 * POST /api/payments/links
 * Creates a Razorpay payment link for an invoice.
 */
export async function POST(request: NextRequest) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const body = await request.json();
 const parsed = createPaymentLinkSchema.safeParse(body);

 if (!parsed.success) {
 return NextResponse.json(
 { success: false, data: null, error: { code: "VALIDATION_ERROR", message: parsed.error.errors[0]?.message } },
 { status: 422 }
 );
 }

 const { invoice_id, amount, description } = parsed.data;

 const { data: invoice } = await supabase()
 .from("invoices")
 .select("*")
 .eq("id", invoice_id)
 .eq("user_id", userId)
 .single();

 if (!invoice) return NextResponse.json({ success: false, data: null, error: { code: "NOT_FOUND", message: "Invoice not found" } }, { status: 404 });

 const razorpay = (await import("@/app/lib/config/razorpay")).getRazorpay();
 const link = await razorpay.paymentLink.create({
 amount: Math.round(amount * 100),
 currency: "INR",
 description: description || `Payment for ${invoice.invoice_number}`,
 reference_id: invoice.invoice_number,
 customer: {
 name: invoice.client_name,
 email: invoice.client_email || undefined,
 },
 });

 return ok({
 id: link.id,
 payment_link: link.short_url || link.link,
 amount,
 status: "pending",
 expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
 short_url: link.short_url,
 }, 201);
 } catch {
 return internalError("Failed to create payment link");
 }
}
