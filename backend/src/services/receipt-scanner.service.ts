import Tesseract from "tesseract.js";
import { supabase } from "../utils/supabase";
import { aiService } from "./ai.service";
import { AppError } from "../utils/response";
import { ProcessingStatus } from "../types";

/**
 * Receipt Scanner Service — OCR processing with OpenAI primary + Tesseract fallback
 */
export class ReceiptScannerService {
 private tesseractWorker: Tesseract.Worker | null = null;

 /**
 * Initialize Tesseract worker (lazy)
 */
 private async getTesseractWorker(): Promise<Tesseract.Worker> {
 if (!this.tesseractWorker) {
 this.tesseractWorker = await Tesseract.createWorker("eng", 1, {
 logger: (m) => console.log(`[Tesseract] ${m.status}: ${m.progress?.toFixed(1)}%`),
 });
 }
 return this.tesseractWorker;
 }

 /**
 * Scan receipt image using OpenAI GPT-4o Vision (primary) with Tesseract fallback
 */
 async scanReceipt(
 imageBuffer: Buffer,
 mimeType: string,
 userId: string,
 receiptId: string | undefined
 ): Promise<{
 extractedData: {
 vendor?: string;
 vendor_address?: string;
 gstin?: string;
 date?: string;
 invoice_number?: string;
 line_items?: unknown[];
 sub_total?: number;
 cgst_amount?: number;
 sgst_amount?: number;
 igst_amount?: number;
 total_amount?: number;
 };
 confidence: number;
 model: string;
 processingTimeMs: number;
 raw_text?: string;
 gst_details?: {
 cgst: Array<{ rate: number; amount: number }>;
 sgst: Array<{ rate: number; amount: number }>;
 igst: Array<{ rate: number; amount: number }>;
 total_tax: number;
 };
 }> {
 const startTime = Date.now();

 try {
 // Primary: OpenAI GPT-4o Vision
 const result = await aiService.scanReceipt(imageBuffer, mimeType);
 const processingTimeMs = Date.now() - startTime;

 // Extract structured data from AI response
 const extractedData = this.parseExtractedData(result.extractedData);
 const gstDetails = await aiService.extractGSTDetails(
 result.extractedData.vendor,
 result.extractedData.raw_text
 );

 // Log AI job
 await aiService.logAIJob(
 userId,
 receiptId,
 "receipt_extraction",
 result.model,
 0,
 0,
 processingTimeMs,
 { extractedData, confidence: result.confidence }
 ).catch(console.error);

 return {
 extractedData,
 confidence: result.confidence,
 model: result.model,
 processingTimeMs,
 raw_text: result.extractedData.raw_text,
 gst_details: gstDetails,
 };
 } catch (openaiError) {
 console.warn("OpenAI scan failed, falling back to Tesseract:", openaiError);
 const processingTimeMs = Date.now() - startTime;

 try {
 return await this.scanWithTesseract(imageBuffer, userId, receiptId, processingTimeMs);
 } catch (tesseractError) {
 throw AppError.aiError(
 `OCR failed: OpenAI error: ${openaiError instanceof Error ? openaiError.message : "unknown"}. Tesseract error: ${tesseractError instanceof Error ? tesseractError.message : "unknown"}`
 );
 }
 }
 }

 /**
 * Tesseract fallback: OCR + GPT-4o-mini text extraction
 */
 private async scanWithTesseract(
 imageBuffer: Buffer,
 userId: string,
 receiptId: string | undefined,
 baseTime: number
 ): Promise<{
 extractedData: {
 vendor?: string;
 vendor_address?: string;
 gstin?: string;
 date?: string;
 invoice_number?: string;
 line_items?: unknown[];
 sub_total?: number;
 cgst_amount?: number;
 sgst_amount?: number;
 igst_amount?: number;
 total_amount?: number;
 };
 confidence: number;
 model: string;
 processingTimeMs: number;
 raw_text?: string;
 gst_details?: {
 cgst: Array<{ rate: number; amount: number }>;
 sgst: Array<{ rate: number; amount: number }>;
 igst: Array<{ rate: number; amount: number }>;
 total_tax: number;
 };
 }> {
 const startTime = Date.now();

 try {
 const worker = await this.getTesseractWorker();
 const { data: text } = await worker.recognize(imageBuffer);
 const ocrText = text as string;
 const processingTimeMs = Date.now() - startTime + baseTime;

 // Use GPT-4o-mini to extract structured data from OCR text
 const result = await aiService.scanReceipt(
 Buffer.from(ocrText),
 "text/plain"
 );

 const extractedData = this.parseExtractedData(result.extractedData);
 const gstDetails = await aiService.extractGSTDetails(
 result.extractedData.vendor,
 result.extractedData.raw_text
 );

 // Log fallback AI job
 await aiService
 .logAIJob(
 userId,
 receiptId,
 "receipt_extraction",
 "tesseract+gpt-4o-mini",
 0,
 0,
 processingTimeMs,
 { extractedData, confidence: result.confidence * 0.85 }
 )
 .catch(console.error);

 return {
 extractedData,
 confidence: Math.min(result.confidence, 0.85),
 model: "tesseract+gpt-4o-mini",
 processingTimeMs,
 raw_text: ocrText,
 gst_details: gstDetails,
 };
 } finally {
 // Do not terminate the worker — reuse for efficiency
 }
 }

 /**
* Parse AI-extracted data into DB-compatible format
*/
 private parseExtractedData(aiData: {
 vendor?: string;
 vendor_address?: string;
 gstin?: string;
 date?: string;
 invoice_number?: string;
 subtotal?: number;
 total_tax?: number;
 total?: number;
 cgst?: Array<{ rate: number; amount: number }>;
 sgst?: Array<{ rate: number; amount: number }>;
 igst?: Array<{ rate: number; amount: number }>;
 items?: unknown[];
 }): {
 vendor?: string;
 vendor_address?: string;
 gstin?: string;
 date?: string;
 invoice_number?: string;
 line_items?: unknown[];
 sub_total?: number;
 cgst_amount?: number;
 sgst_amount?: number;
 igst_amount?: number;
 total_amount?: number;
 } {
 const cgstTotal = aiData.cgst?.reduce((sum, item) => sum + (item.amount || 0), 0) || 0;
 const sgstTotal = aiData.sgst?.reduce((sum, item) => sum + (item.amount || 0), 0) || 0;
 const igstTotal = aiData.igst?.reduce((sum, item) => sum + (item.amount || 0), 0) || 0;

 return {
 vendor: aiData.vendor,
 vendor_address: aiData.vendor_address,
 gstin: aiData.gstin,
 date: aiData.date,
 invoice_number: aiData.invoice_number,
 line_items: aiData.items || [],
 sub_total: aiData.subtotal,
 cgst_amount: cgstTotal,
 sgst_amount: sgstTotal,
 igst_amount: igstTotal,
 total_amount: aiData.total || (aiData.subtotal || 0) + cgstTotal + sgstTotal + igstTotal,
 };
 }

 /**
 * Update receipt status in DB
 */
 async updateReceiptStatus(
 receiptId: string,
 status: ProcessingStatus,
 error?: string
 ): Promise<void> {
 const updates: Record<string, unknown> = {
 processing_status: status,
 updated_at: new Date().toISOString(),
 };

 if (status === "completed") {
 updates.processed_at = new Date().toISOString();
 }

 if (error) {
 updates.processing_error = error;
 }

 const { error: dbError } = await supabase
 .from("receipts")
 .update(updates)
 .eq("id", receiptId);

 if (dbError) {
 console.error(`Failed to update receipt ${receiptId} status:`, dbError);
 }
 }

 /**
 * Dispose Tesseract worker (call on shutdown)
 */
 async dispose(): Promise<void> {
 if (this.tesseractWorker) {
 await this.tesseractWorker.terminate();
 this.tesseractWorker = null;
 }
 }
}

export const receiptScannerService = new ReceiptScannerService();
