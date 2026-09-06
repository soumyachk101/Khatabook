import { NextRequest, NextResponse } from "next/server";
import { ok, unauthorized, validationError, internalError } from "@/app/lib/utils/response";
import { supabase } from "@/app/lib/supabase";

async function getUserFromRequest(request: NextRequest): Promise<string | null> {
 const authHeader = request.headers.get("authorization");
 if (!authHeader?.startsWith("Bearer ")) return null;
 const { data } = await supabase().auth.getUser(authHeader.slice(7));
 return data.user?.id || null;
}

/**
 * POST /api/expenses/import
 * Bulk import expenses from CSV.
 * In production, this would queue a job; for now, parse synchronously.
 */
export async function POST(request: NextRequest) {
 try {
 const userId = await getUserFromRequest(request);
 if (!userId) return unauthorized();

 const formData = await request.formData();
 const file = formData.get("file") as File | null;
 const businessId = formData.get("business_id") as string | null;

 if (!file) {
 return NextResponse.json(
 { success: false, data: null, error: { code: "VALIDATION_ERROR", message: "CSV file is required" } },
 { status: 422 }
 );
 }

 if (!businessId) {
 return NextResponse.json(
 { success: false, data: null, error: { code: "VALIDATION_ERROR", message: "business_id is required" } },
 { status: 422 }
 );
 }

 // Read CSV
 const text = await file.text();
 const lines = text.split(/\r?\n/).filter(Boolean);
 if (lines.length < 2) {
 return NextResponse.json(
 { success: false, data: null, error: { code: "VALIDATION_ERROR", message: "CSV must have header and at least one row" } },
 { status: 422 }
 );
 }

 const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
 const expectedHeaders = ["date", "category", "description", "amount"];
 for (const h of expectedHeaders) {
 if (!header.includes(h)) {
 return NextResponse.json(
 { success: false, data: null, error: { code: "VALIDATION_ERROR", message: `Missing required header: ${h}` } },
 { status: 422 }
 );
 }
 }

 const imported: unknown[] = [];
 const errors: unknown[] = [];

 for (let i = 1; i < lines.length; i++) {
 const cells = lines[i].split(",").map((c) => c.trim());
 const row: Record<string, string> = {};
 header.forEach((h, idx) => (row[h] = cells[idx] || ""));

 const amount = Number(row.amount);
 const date = row.date;

 if (!date || !row.description || isNaN(amount) || amount <= 0) {
 errors.push({ row: i + 1, error: "Missing or invalid fields", data: row });
 continue;
 }

 // Resolve category
 let categoryId: string | null = null;
 if (row.category) {
 const slug = row.category.toLowerCase().replace(/\s+/g, "-");
 const { data: cat } = await supabase()
 .from("categories")
 .select("id")
 .or(`slug.eq.${slug},name.ilike.${row.category}`)
 .or(`owner_id.eq.${userId},is_system_default.eq.true`)
 .limit(1)
 .single();
 categoryId = cat?.id || null;
 }

 let description = row.description;
 const result = await supabase()
 .from("expenses")
 .insert({
 user_id: userId,
 business_id: businessId,
 description: row.description,
 category_id: categoryId,
 amount,
 expense_date: date,
 payment_method: row.payment_method || null,
 vendor_name: row.vendor || null,
 notes: row.notes || null,
 tags: row.tags ? row.tags.split(";").map((t) => t.trim()) : [],
 })
 .select()
 .single();

 if (result.error) {
 errors.push({ row: i + 1, error: result.error.message, data: row });
 } else {
 imported.push(result.data);
 }
 }

 return ok({
 job_id: `import-${Date.now()}`,
 status: errors.length === 0 ? "completed" : "completed",
 total_rows: lines.length - 1,
 imported: imported.length,
 failed: errors.length,
 errors,
 }, 202);
 } catch {
 return internalError("Failed to import expenses");
 }
}
