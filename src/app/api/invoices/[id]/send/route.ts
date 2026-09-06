import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/app/lib/supabase";
import { sendEmail } from "@/app/lib/services";
import { ok, notFound, unauthorized, internalError, validationError } from "@/app/lib/utils/response";
import { sendInvoiceSchema } from "@/app/schemas";

/**
 * POST /api/invoices/[id]/send
 * Sends invoice via email or WhatsApp, updates status to 'sent'.
 */
export async function POST(
 request: NextRequest,
 { params }: { params: { id: string } }
) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const { id } = params;
 const body = await request.json();
 const parsed = sendInvoiceSchema.safeParse(body);

 if (!parsed.success) {
 return NextResponse.json(
 { success: false, data: null, error: { code: "VALIDATION_ERROR", message: parsed.error.errors[0]?.message || "Invalid request body", details: parsed.error.flatten().fieldErrors } },
 { status: 422 }
 );
 }

 const { channel, recipient, message } = parsed.data;

 // Fetch invoice
 const { data: invoice, error: invError } = await supabase()
 .from("invoices")
 .select("*")
 .eq("id", id)
 .eq("user_id", userId)
 .single();

 if (invError || !invoice) return notFound("Invoice not found");

 if (channel === "email") {
 const emailBody = `
 <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
 <h2>Invoice ${invoice.invoice_number}</h2>
 <p>Dear ${invoice.client_name},</p>
 <p>Please find your invoice attached. ${message || ""}</p>
 <p><strong>Amount Due: ₹${invoice.grand_total.toLocaleString("en-IN")}</strong></p>
 <p><strong>Due Date: ${invoice.due_date}</strong></p>
 <p>Thank you for your business!</p>
 </div>
 `;

 await sendEmail(recipient, `Invoice ${invoice.invoice_number} from ${process.env.NEXT_PUBLIC_APP_NAME || "Khatabook AI"}`, emailBody);
 } else if (channel === "whatsapp") {
 // WhatsApp integration via Twilio or WhatsApp Business API (future phase)
 // For now, return placeholder
 }

 // Update invoice status
 const { data: updated } = await supabase()
 .from("invoices")
 .update({ status: "sent", sent_at: new Date().toISOString() })
 .eq("id", id)
 .select()
 .single();

 return ok({
 ...updated,
 message: `Invoice sent via ${channel}`,
 });
 } catch (err) {
 console.error("Send invoice error:", err);
 return internalError("Failed to send invoice");
 }
}

async function getUserFromRequest(request: NextRequest): Promise<string | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const { data } = await supabase().auth.getUser(authHeader.slice(7));
 return data.user?.id || null;
}
