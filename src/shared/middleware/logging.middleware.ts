import { Request, Response, NextFunction } from 'express';
import morgan from 'morgan';
import logger, { httpLogStream, loggers } from '../../lib/logger.js';
import type { AuthRequest } from '../../types/index.js';

// Custom Morgan token for user ID
morgan.token('user-id', (req: Request) => {
  const authReq = req as AuthRequest;
  return authReq.user?.id || 'anonymous';
});

// Custom Morgan token for response time in ms
morgan.token('response-time-ms', (req: Request, res: Response) => {
  const startTime = res.locals.startTime;
  if (!startTime) return '-';
  return `${Date.now() - startTime}ms`;
});

// Custom format string for Morgan
const morganFormat = process.env.NODE_ENV === 'production'
  ? ':method :url :status :response-time-ms - :user-id'
  : ':method :url :status :response-time ms - :user-id - :res[content-length]';

// Morgan middleware for HTTP request logging
export const httpLogger = morgan(morganFormat, {
  stream: httpLogStream,
  skip: (req: Request) => {
    // Skip logging for health check endpoints
    return req.url === '/health' || req.url === '/api/health';
  },
});

// Middleware to track request start time
export const requestTimer = (req: Request, res: Response, next: NextFunction) => {
  res.locals.startTime = Date.now();
  next();
};

// Middleware to log request details
export const requestLogger = (req: AuthRequest, res: Response, next: NextFunction) => {
  const { method, originalUrl, user } = req;
  loggers.api.request(method, originalUrl, user?.id);
  next();
};

// Middleware to log response details
export const responseLogger = (req: Request, res: Response, next: NextFunction) => {
  const originalSend = res.send;
  const originalJson = res.json;

  // Intercept res.send
  res.send = function (data: any) {
    const duration = Date.now() - (res.locals.startTime || Date.now());
    loggers.api.response(req.method, req.originalUrl, res.statusCode, duration);
    return originalSend.call(this, data);
  };

  // Intercept res.json
  res.json = function (data: any) {
    const duration = Date.now() - (res.locals.startTime || Date.now());
    loggers.api.response(req.method, req.originalUrl, res.statusCode, duration);
    return originalJson.call(this, data);
  };

  next();
};

// Middleware to log unhandled errors
export const errorLogger = (err: Error, req: AuthRequest, res: Response, next: NextFunction) => {
  const { method, originalUrl, user } = req;
  loggers.api.error(method, originalUrl, err, user?.id);
  next(err); // Pass to next error handler
};

// Log application startup
export const logStartup = (port: number | string) => {
  logger.info('🚀 Application started', {
    port,
    env: process.env.NODE_ENV || 'development',
    nodeVersion: process.version,
  });
};

// Log application shutdown
export const logShutdown = (signal: string) => {
  logger.info('👋 Application shutting down', { signal });
};

export default logger;
