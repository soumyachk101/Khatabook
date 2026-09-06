import { Router, Response } from "express";
import { asyncHandler } from "../../middleware/error-handler";
import type { AuthenticatedRequest } from "../../middleware/auth";
import { authMiddleware } from "../../middleware/auth";
import { success, error, Errors } from "../../utils/response";

const router = Router();

// POST /receipts/:id/rescan
router.post(
 "/:id/rescan",
 authMiddleware,
 asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 const receiptService = new (await import("../../services/receipt.service")).ReceiptService(req.user!.id);
 try {
 const result = await receiptService.rescanReceipt(req.params.id);
 return success(res, result);
 } catch (err: any) {
 console.error("Rescan error:", err);
 return error(res, 500, "AI_PROCESSING_FAILED", err.message || "Rescan failed");
 }
 })
);

// POST /receipts/:id/convert-to-expense
router.post(
 "/:id/convert-to-expense",
 authMiddleware,
 asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
 const { category_id } = req.body;
 if (!category_id) {
 return error(res, 422, "VALIDATION_ERROR", "category_id is required");
 }

 const receiptService = new (await import("../../services/receipt.service")).ReceiptService(req.user!.id);
 try {
 const result = await receiptService.convertToExpense(req.params.id, category_id);
 return success(res, result);
 } catch (err: any) {
 return error(res, 500, "INTERNAL_ERROR", err.message || "Conversion failed");
 }
 })
);

export default router;
