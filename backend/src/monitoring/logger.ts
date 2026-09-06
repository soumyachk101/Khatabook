// =============================================================================
// Khatabook AI — Logger (Winston)
// =============================================================================
// Structured JSON logging with Winston for the backend API.

import winston from 'winston';

// Define log format
const logFormat = winston.format.combine(
 winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
 winston.format.errors({ stack: true }),
 winston.format.splat(),
 winston.format.json()
);

// Create logger instance
export const logger = winston.createLogger({
 level: process.env.LOG_LEVEL || 'info',
 format: logFormat,
 defaultMeta: {
 service: 'khatabook-backend',
 environment: process.env.NODE_ENV || 'development',
 },
 transports: [
 // Write all logs with level 'error' and below to error.log
 new winston.transports.File({
 filename: 'logs/error.log',
 level: 'error',
 maxsize: 5242880, // 5MB
 maxFiles: 5,
 }),
 // Write all logs to combined.log
 new winston.transports.File({
 filename: 'logs/combined.log',
 maxsize: 5242880,
 maxFiles: 5,
 }),
 ],
 // Log to console in development
 ...(process.env.NODE_ENV !== 'production'
 ? [
 new winston.transports.Console({
 format: winston.format.combine(
 winston.format.colorize(),
 winston.format.printf(({ timestamp, level, message, service, ...meta }) => {
 const metaStr = Object.keys(meta).length > 0 ? JSON.stringify(meta) : '';
 return `${timestamp} [${service}] ${level}: ${message} ${metaStr}`;
 }),
 }),
 ]
 : []),
});

// Handle uncaught exceptions and unhandled rejections
if (process.env.NODE_ENV === 'production') {
 logger.exceptions.handle(
 new winston.transports.File({ filename: 'logs/exceptions.log' })
 );
}

// Ensure logs directory exists (best-effort, no-op if it already exists)
try {
 import('fs').then(fs => {
 if (!fs.existsSync('logs')) {
 fs.mkdirSync('logs', { recursive: true });
 }
 });
 } catch {
 // Ignore — logs directory may already exist or may be provided by Railway volume
 }

export default logger;
