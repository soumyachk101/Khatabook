import { Request, Response, NextFunction } from "express";
import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "../utils/redis";

// -------------------------------------------------------
// Rate limiters
// -------------------------------------------------------

// General authenticated endpoints: 100 req/min
export const generalLimiter = new Ratelimit({
 redis,
 limiter: Ratelimit.slidingWindow(100, "1 m"),
 analytics: true,
 prefix: "ratelimit:general",
});

// Stricter limit for AI endpoints: 10 req/min
export const aiLimiter = new Ratelimit({
 redis,
 limiter: Ratelimit.slidingWindow(10, "1 m"),
 analytics: true,
 prefix: "ratelimit:ai",
});

// Payment endpoints: 30 req/min
export const paymentLimiter = new Ratelimit({
 redis,
 limiter: Ratelimit.slidingWindow(30, "1 m"),
 analytics: true,
 prefix: "ratelimit:payment",
});

// Webhook endpoints: 200 req/min (higher because multiple events)
export const webhookLimiter = new Ratelimit({
 redis,
 limiter: Ratelimit.slidingWindow(200, "1 m"),
 analytics: true,
 prefix: "ratelimit:webhook",
});

// Upload endpoints: 20 req/min
export const uploadLimiter = new Ratelimit({
 redis,
 limiter: Ratelimit.slidingWindow(20, "1 m"),
 analytics: true,
 prefix: "ratelimit:upload",
});

/**
 * Apply a rate limiter to a route
 */
export function rateLimit(limiter: Ratelimit) {
 return async (req: Request, res: Response, next: NextFunction) => {
 try {
 // Try to use Upstash rate limiter
 const identifier = (req as Request & { user?: { id: string } }).user?.id || req.ip;
 const { success, limit, remaining, reset } = await limiter.limit(identifier);

 res.setHeader("X-RateLimit-Limit", limit.toString());
 res.setHeader("X-RateLimit-Remaining", remaining.toString());
 res.setHeader("X-RateLimit-Reset", reset.toString());

 if (!success) {
 res.status(429).json({
 success: false,
 data: null,
 error: {
 code: "RATE_LIMIT_EXCEEDED",
 message: "Too many requests. Please try again later.",
 details: { retry_after: reset },
 },
 });
 return;
 }

 next();
 } catch (err) {
 // If Redis is down, fail open (don't block legitimate requests)
 console.warn("Rate limiter error (failing open):", err);
 next();
 }
 };
}

// Convenience exports
export const generalRateLimit = rateLimit(generalLimiter);
export const aiRateLimit = rateLimit(aiLimiter);
export const paymentRateLimit = rateLimit(paymentLimiter);
export const webhookRateLimit = rateLimit(webhookLimiter);
export const uploadRateLimit = rateLimit(uploadLimiter);
