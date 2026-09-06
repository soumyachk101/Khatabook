import { Request, Response, NextFunction } from "express";

export interface AppError extends Error {
 statusCode?: number;
 code?: string;
 details?: Record<string, unknown>;
}

/**
 * Global error handler middleware.
 * Catches errors from route handlers and formats them consistently.
 */
export function errorHandler(
 err: AppError,
 req: Request,
 res: Response,
 _next: NextFunction
): void {
 const statusCode = err.statusCode || 500;
 const code = err.code || "INTERNAL_ERROR";

 console.error(`[${req.method} ${req.path}] Error:`, {
 statusCode,
 code,
 message: err.message,
 stack: err.stack,
 });

 res.status(statusCode).json({
 success: false,
 data: null,
 error: {
 code,
 message: err.message || "Internal server error",
 details: err.details || {},
 },
 });
}

/**
 * 404 Not Found handler
 */
export function notFoundHandler(req: Request, res: Response): void {
 res.status(404).json({
 success: false,
 data: null,
 error: {
 code: "NOT_FOUND",
 message: `Route ${req.method} ${req.path} not found`,
 details: {},
 },
 });
}

/**
 * Async wrapper - converts promise rejections to thrown errors
 */
export function asyncHandler(
 fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void
) {
 return (req: Request, res: Response, next: NextFunction): void => {
 Promise.resolve(fn(req, res, next)).catch(next);
 };
}
