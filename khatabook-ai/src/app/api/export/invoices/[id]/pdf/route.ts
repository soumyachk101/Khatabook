import { NextRequest, NextResponse } from "next/server";
import { ok, unauthorized, internalError } from "@/app/lib/utils/response";

async function getUserFromRequest(request: NextRequest): Promise<string | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const { data } = await supabase().auth.getUser(authHeader.slice(7));
 return data.user?.id || null;
}

/**
 * GET /api/export/invoices/[id]/pdf
 * Returns a PDF for the invoice (placeholder — in production, generates on-demand).
 */
export async function GET(
 request: NextRequest,
 { params }: { params: { id: string } }
) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const { data: invoice } = await supabase()
 .from("invoices")
 .select("*")
 .eq("id", params.id)
 .eq("user_id", userId)
 .single();

 if (!invoice) return new NextResponse("Invoice not found", { status: 404 });

 if (!invoice.pdf_url) {
 // In production, generate PDF via @react-pdf/renderer or Puppeteer
 // For now, return a placeholder
 return new NextResponse(
 `Invoice ${invoice.invoice_number} — PDF generation is a Phase 2 feature.`,
 { status: 501, headers: { "Content-Type": "text/plain" } }
 );
 }

 // Fetch and serve the PDF
 const pdfResponse = await fetch(invoice.pdf_url);
 const pdfBuffer = await pdfResponse.arrayBuffer();

 return new NextResponse(Buffer.from(pdfBuffer), {
 headers: {
 "Content-Type": "application/pdf",
 "Content-Disposition": `attachment; filename=invoice-${invoice.invoice_number}.pdf`,
 },
 });
 } catch {
 return internalError("Failed to export invoice PDF");
 }
}
