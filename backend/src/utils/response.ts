import { Response } from 'express';
import { ApiResponse } from '../types';

export function successResponse<T>(
 res: Response,
 data: T,
 statusCode: number = 200
): Response<ApiResponse<T>> {
 return res.status(statusCode).json({
 success: true,
 data,
 error: null,
 });
}

export function errorResponse(
 res: Response,
 code: string,
 message: string,
 statusCode: number = 400,
 details?: Record<string, unknown>
): Response<ApiResponse> {
 return res.status(statusCode).json({
 success: false,
 data: null,
 error: {
 code,
 message,
 details,
 },
 });
}

export function paginatedResponse<T>(
 res: Response,
 items: T[],
 total: number,
 page: number,
 limit: number
): Response<ApiResponse> {
 return successResponse(res, {
 items,
 pagination: {
 page,
 limit,
 total,
 pages: Math.ceil(total / limit),
 },
 });
}
