import { Request, Response, NextFunction } from "express";
import cors from "cors";

const allowedOrigins = [
 "http://localhost:3000",
 "http://localhost:3001",
 "http://localhost:5173",
 "http://localhost:5174",
 "https://khatabookai.com",
 "https://app.khatabookai.com",
 "https://*.khatabookai.com",
];

export const corsMiddleware = cors({
 origin: (origin, callback) => {
 // Allow requests with no origin (e.g., mobile apps, curl, Postman)
 if (!origin) return callback(null, true);
 if (allowedOrigins.some((o) => origin === o || (o.startsWith("*") && origin.endsWith(o.slice(2))))) {
 return callback(null, true);
 }
 return callback(new Error("Not allowed by CORS"), false);
 },
 credentials: true,
 methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
 allowedHeaders: [
 "Content-Type",
 "Authorization",
 "X-Requested-With",
 "Accept",
 "Origin",
 ],
 maxAge: 86400, // 24 hours preflight cache
});

/**
 * Security headers
 */
export function securityHeaders(
 req: Request,
 res: Response,
 next: NextFunction
): void {
 res.setHeader("X-Content-Type-Options", "nosniff");
 res.setHeader("X-Frame-Options", "DENY");
 res.setHeader("X-XSS-Protection", "1; mode=block");
 res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
 res.setHeader(
 "Permissions-Policy",
 "geolocation=(), microphone=(), camera=()"
 );
 next();
}
