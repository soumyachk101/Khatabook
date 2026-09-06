import OpenAI from "openai";
import { supabase } from "../utils/supabase";
import { AIExtractedData, GSTDetails } from "../types";
import { AppError } from "../utils/response";

const openai = new OpenAI({
 apiKey: process.env.OPENAI_API_KEY,
});

const PRIMARY_MODEL = process.env.OPENAI_PRIMARY_MODEL || "gpt-4o";
const FALLBACK_MODEL = process.env.OPENAI_FALLBACK_MODEL || "gpt-4o-mini";

/**
 * AI Service — handles receipt scanning, categorization, and GST extraction via OpenAI
 */
export class AIService {
 /**
 * Scan a receipt image and extract structured data using GPT-4o Vision
 */
 async scanReceipt(
 imageBuffer: Buffer,
 mimeType: string = "image/jpeg",
 language = "en"
 ): Promise<{ extractedData: AIExtractedData; confidence: number; model: string }> {
 try {
 const base64Image = imageBuffer.toString("base64");

 const response = await openai.chat.completions.create({
 model: PRIMARY_MODEL,
 messages: [
 {
 role: "user",
 content: [
 {
 type: "text",
 text: this.getReceiptPrompt(language),
 },
 {
 type: "image_url",
 image_url: {
 url: `data:${mimeType};base64,${base64Image}`,
 detail: "high",
 },
 },
 ],
 },
 ],
 response_format: { type: "json_object" },
 temperature: 0.1,
 max_tokens: 2048,
 });

 const content = response.choices[0]?.message?.content;
 if (!content) {
 throw new AppError("No response from OpenAI", 503, "SERVICE_UNAVAILABLE");
 }

 const extractedData = JSON.parse(content) as AIExtractedData;
 const confidence = this.calculateConfidence(extractedData);

 return {
 extractedData,
 confidence,
 model: PRIMARY_MODEL,
 };
 } catch (err) {
 console.error("OpenAI scan failed, trying fallback:", err);
 // Try fallback model
 try {
 return await this.scanWithFallback(imageBuffer, mimeType, language);
 } catch (fallbackErr) {
 throw AppError.aiError("Both primary and fallback AI models failed");
 }
 }
 }

 /**
 * Fallback: use GPT-4o-mini for text-based extraction (requires pre-processed text)
 */
 private async scanWithFallback(
 imageBuffer: Buffer,
 mimeType: string,
 language: string
 ): Promise<{ extractedData: AIExtractedData; confidence: number; model: string }> {
 const response = await openai.chat.completions.create({
 model: FALLBACK_MODEL,
 messages: [
 {
 role: "user",
 content: [
 {
 type: "text",
 text: this.getReceiptPrompt(language),
 },
 {
 type: "image_url",
 image_url: {
 url: `data:${mimeType};base64,${imageBuffer.toString("base64")}`,
 detail: "high",
 },
 },
 ],
 },
 ],
 response_format: { type: "json_object" },
 temperature: 0.1,
 max_tokens: 2048,
 });

 const content = response.choices[0]?.message?.content;
 if (!content) {
 throw new AppError("No response from fallback model", 503, "SERVICE_UNAVAILABLE");
 }

 const extractedData = JSON.parse(content) as AIExtractedData;
 const confidence = this.calculateConfidence(extractedData) * 0.85; // Penalize fallback

 return {
 extractedData,
 confidence: Math.max(confidence, 0.1),
 model: FALLBACK_MODEL,
 };
 }

 /**
 * Categorize a receipt based on extracted data
 */
 async categorizeReceipt(
 vendor?: string,
 rawText?: string,
 items?: AIExtractedData["items"]
 ): Promise<{ category: string; confidence: number; alternatives: Array<{ name: string; confidence: number }> }> {
 const response = await openai.chat.completions.create({
 model: FALLBACK_MODEL,
 messages: [
 {
 role: "system",
 content: `You are a receipt categorizer for Indian freelancers and small businesses.
 Categorize receipts into one of these categories:
 Office Supplies, Travel & Transport, Meals & Entertainment, Electricity & Utilities,
 Internet & Phone, Marketing & Advertising, Software & Subscriptions, Equipment & Hardware,
 Professional Services, Salary & Wages, Rent & Office Space, Insurance, Fuel,
 Courier & Shipping, Training & Courses, Client Payment, Freelance Project,
 Consulting, Royalties, Interest Income.
 Return JSON: {"category": "...", "confidence": 0.0-1.0, "alternatives": [{"name": "...", "confidence": 0.0-1.0}]}`,
 },
 {
 role: "user",
 content: JSON.stringify({
 vendor,
 raw_text: rawText?.slice(0, 500),
 amount: items?.length ? items[0].amount : null,
 items: items?.slice(0, 5),
 }),
 },
 ],
 response_format: { type: "json_object" },
 temperature: 0,
 });

 const content = response.choices[0]?.message?.content;
 if (!content) {
 throw new AppError("Failed to categorize receipt", 503, "SERVICE_UNAVAILABLE");
 }

 return JSON.parse(content);
 }

 /**
 * Extract GST details from receipt text
 */
 async extractGSTDetails(
 vendorName?: string,
 rawText?: string
 ): Promise<GSTDetails> {
 const response = await openai.chat.completions.create({
 model: FALLBACK_MODEL,
 messages: [
 {
 role: "system",
 content: `You are a GST extraction engine for Indian receipts.
 Extract CGST, SGST, and IGST amounts from the receipt text.
 Return JSON: {"cgst": [{"rate": 9, "amount": 450}], "sgst": [{"rate": 9, "amount": 450}], "igst": [{"rate": 18, "amount": 900}], "total_tax": 1800}`,
 },
 {
 role: "user",
 content: JSON.stringify({
 vendor: vendorName,
 raw_text: rawText?.slice(0, 1000),
 }),
 },
 ],
 response_format: { type: "json_object" },
 temperature: 0,
 });

 const content = response.choices[0]?.message?.content;
 if (!content) {
 return { cgst: [], sgst: [], igst: [], total_tax: 0 };
 }

 return JSON.parse(content);
 }

 /**
 * Suggest invoice line items based on a description
 */
 async suggestInvoiceItems(
 description: string
 ): Promise<Array<{
 description: string;
 hsn_sac: string;
 suggested_rate: number;
 suggested_unit: string;
 cgst_rate: number;
 sgst_rate: number;
 igst_rate: number;
 }>> {
 const response = await openai.chat.completions.create({
 model: FALLBACK_MODEL,
 messages: [
 {
 role: "system",
 content: `You are an Indian business invoice assistant. Given a service description, suggest appropriate HSN/SAC codes, rates, and GST rates.
 Knowledge base:
 - Web Development: HSN 998314, Rate: 500-2000/hr, GST 18%
 - Graphic Design: HSN 998382, Rate: 1000-5000/project, GST 18%
 - Content Writing: HSN 998399, Rate: 0.50-2/word, GST 18%
 - Digital Marketing: HSN 998399, Rate: 5000-50000/month, GST 18%
 - Accounting: HSN 998260, Rate: 1000-5000/month, GST 18%
 - Legal Consulting: HSN 998261, Rate: 500-3000/hour, GST 18%
 - Photography: HSN 998722, Rate: 5000-50000/event, GST 18%
 Return JSON: {"suggestions": [{"description": "...", "hsn_sac": "...", "suggested_rate": 5000, "suggested_unit": "project", "cgst_rate": 9, "sgst_rate": 9, "igst_rate": 0}]}`,
 },
 {
 role: "user",
 content: description,
 },
 ],
 response_format: { type: "json_object" },
 temperature: 0.2,
 });

 const content = response.choices[0]?.message?.content;
 if (!content) return [];

 const parsed = JSON.parse(content);
 return parsed.suggestions || [];
 }

 /**
 * Log AI job for tracking and quota management
 */
 async logAIJob(
 userId: string,
 receiptId: string | undefined,
 jobType: string,
 model: string,
 promptTokens: number,
 completionTokens: number,
 latencyMs: number,
 result?: unknown,
 error?: string
 ): Promise<void> {
 const totalCostUsd = this.estimateCost(model, promptTokens, completionTokens);

 await supabase.from("ai_jobs").insert({
 user_id: userId,
 receipt_id: receiptId,
 job_type: jobType,
 status: error ? "failed" : "completed",
 model_used: model,
 prompt_tokens: promptTokens,
 completion_tokens: completionTokens,
 total_cost_usd: totalCostUsd,
 latency_ms: latencyMs,
 result: result ? JSON.parse(JSON.stringify(result)) : null,
 error,
 started_at: new Date(Date.now() - latencyMs).toISOString(),
 completed_at: new Date().toISOString(),
 });

 // Update user's AI credit usage (direct update since RPC may not exist)
 await supabase
 .from("profiles")
 .update({ ai_credits_used: supabase.raw(`ai_credits_used + ${Math.ceil((promptTokens + completionTokens) / 1000)}`) })
 .eq("id", userId);
 }

 // -------------------------------------------------------
 // Private helpers
 // -------------------------------------------------------

 private getReceiptPrompt(language: string): string {
 return `You are an expert receipt/invoice OCR extraction engine specializing in Indian retail and business receipts.

Extract ALL visible information from this receipt image and return a valid JSON object with this exact schema:
{
 "vendor": "Store/Business Name",
 "vendor_address": "Full address if visible",
 "gstin": "GSTIN if visible, else null",
 "date": "YYYY-MM-DD",
 "time": "HH:MM:SS or null",
 "invoice_number": "Invoice/Receipt number or null",
 "payment_method": "UPI/Cash/Card/Cheque/Other or null",
 "items": [
 {
 "name": "Item description",
 "hsn_sac": "HSN or SAC code if visible",
 "quantity": 1,
 "unit": "pcs/kg/ltr/etc",
 "rate": 100.00,
 "discount": 0,
 "amount": 100.00
 }
 ],
 "subtotal": 1000.00,
 "total_tax": 180.00,
 "total": 1180.00,
 "round_off": 0.00,
 "amount_paid": 1180.00,
 "change": 0.00,
 "cgst": [{"rate": 9, "amount": 90.00}],
 "sgst": [{"rate": 9, "amount": 90.00}],
 "igst": [{"rate": 0, "amount": 0.00}],
 "confidence_note": "Brief note about scan quality"
}

RULES:
- Always return valid JSON. Never include markdown or explanations outside the JSON.
- If a field is not visible, use null (for strings/numbers) or [] (for arrays).
- For Indian GST receipts, split tax into CGST/SGST (intra-state) or IGST (inter-state).
- CGST + SGST should sum to total_tax for intra-state. IGST is used for inter-state.
- Amounts: use numbers, not strings. E.g., 2450.50 not "Rs. 2,450.50".
- Date format: always YYYY-MM-DD.
- If the receipt is heavily damaged or unreadable, return {"error": "unreadable", "raw_text": "..."}.
- Do not hallucinate data. If unsure, set to null.

IMPORTANT: This is a 100% accurate extraction task. Never guess or invent data.`;
 }

 private calculateConfidence(data: AIExtractedData): number {
 if (data.error === "unreadable") return 0;
 if (!data.vendor && !data.total) return 0.1;
 if (!data.vendor || !data.total) return 0.5;
 if (!data.date) return 0.7;
 if (data.items && data.items.length > 0) return 0.85;
 return 0.75;
 }

 private estimateCost(model: string, promptTokens: number, completionTokens: number): number {
 const rates: Record<string, { input: number; output: number }> = {
 "gpt-4o": { input: 2.5 / 1_000_000, output: 10 / 1_000_000 },
 "gpt-4o-mini": { input: 0.15 / 1_000_000, output: 0.6 / 1_000_000 },
 };
 const rate = rates[model] || rates["gpt-4o"];
 return promptTokens * rate.input + completionTokens * rate.output;
 }
}

export const aiService = new AIService();
