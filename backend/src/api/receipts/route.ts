import { Router, Response } from "express";
import { supabase } from "../../utils/supabase";
import { success, error, Errors } from "../../utils/response";
import { updateReceiptSchema } from "../../utils/validators";
import type { AuthenticatedRequest } from "../../middleware/auth";
import { authMiddleware } from "../../middleware/auth";
import { asyncHandler } from "../../middleware/error-handler";
import { receiptScannerService } from "../../services/receipt-scanner.service";
import { aiService } from "../../services/ai.service";
import { AppError } from "../../utils/response";

const router = Router();

// -------------------------------------------------------
// POST /receipts/upload
// -------------------------------------------------------
router.post(
 "/upload",
 authMiddleware,
 asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 // In production, use multer for multipart/form-data
 // For now, accept base64-encoded image in body
 const { image, filename, mime_type, business_id, auto_categorize } = req.body;

 if (!image) {
 return error(res, 422, "VALIDATION_ERROR", "Image data is required");
 }

 // Decode base64 image
 const imageBuffer = Buffer.from(image, "base64");
 const fileName = filename || `receipt-${Date.now()}`;
 const mimeType = mime_type || "image/jpeg";

 const receiptService = new (await import("../../services/receipt.service")).ReceiptService(req.user!.id);
 const result = await receiptService.uploadReceipt(imageBuffer, fileName, mimeType, business_id);

 return success(res, result, 201);
 })
);

// -------------------------------------------------------
// GET /receipts
// -------------------------------------------------------
router.get(
 "/",
 authMiddleware,
 asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 const filters = {
 business_id: req.query.business_id as string | undefined,
 category: req.query.category as string | undefined,
 vendor: req.query.vendor as string | undefined,
 min_amount: req.query.min_amount ? Number(req.query.min_amount) : undefined,
 max_amount: req.query.max_amount ? Number(req.query.max_amount) : undefined,
 tags: req.query.tags as string | undefined,
 status: req.query.status as string | undefined,
 from: req.query.from as string | undefined,
 to: req.query.to as string | undefined,
 page: Number(req.query.page) || 1,
 limit: Math.min(Number(req.query.limit) || 20, 100),
 sort: req.query.sort as string | undefined,
 order: (req.query.order as "asc" | "desc") || "desc",
 };

 const receiptService = new (await import("../../services/receipt.service")).ReceiptService(req.user!.id);
 const result = await receiptService.listReceipts(filters);
 return success(res, result);
 })
);

// -------------------------------------------------------
// GET /receipts/:id
// -------------------------------------------------------
router.get(
 "/:id",
 authMiddleware,
 asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 const receiptService = new (await import("../../services/receipt.service")).ReceiptService(req.user!.id);
 const receipt = await receiptService.getReceipt(req.params.id);
 return success(res, receipt);
 })
);

// -------------------------------------------------------
// PATCH /receipts/:id
// -------------------------------------------------------
router.patch(
 "/:id",
 authMiddleware,
 asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 const validated = updateReceiptSchema.parse(req.body);
 const receiptService = new (await import("../../services/receipt.service")).ReceiptService(req.user!.id);
 const receipt = await receiptService.updateReceipt(req.params.id, validated);
 return success(res, receipt);
 })
);

// -------------------------------------------------------
// DELETE /receipts/:id
// -------------------------------------------------------
router.delete(
 "/:id",
 authMiddleware,
 asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 const receiptService = new (await import("../../services/receipt.service")).ReceiptService(req.user!.id);
 await receiptService.deleteReceipt(req.params.id);
 return success(res, { message: "Receipt deleted" });
 })
);

export default router;
