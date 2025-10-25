import rateLimit from 'express-rate-limit';
import type { AuthRequest } from '../../types/index.js';
import { Response } from 'express';

// General API rate limiter
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: AuthRequest, res: Response) => {
    res.status(429).json({
      error: 'Too many requests',
      message: 'You have exceeded the 100 requests in 15 minutes limit!',
      retryAfter: Math.ceil(req.rateLimit?.resetTime ? (new Date(req.rateLimit.resetTime).getTime() - Date.now()) / 1000 : 0),
    });
  },
});

// Strict rate limiter for authentication endpoints
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 login/register requests per windowMs
  message: 'Too many authentication attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful requests
  handler: (req: AuthRequest, res: Response) => {
    res.status(429).json({
      error: 'Too many authentication attempts',
      message: 'You have exceeded the 5 authentication attempts in 15 minutes limit!',
      retryAfter: Math.ceil(req.rateLimit?.resetTime ? (new Date(req.rateLimit.resetTime).getTime() - Date.now()) / 1000 : 0),
    });
  },
});

// Rate limiter for creating content (posts, comments)
export const createLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // Limit each IP to 10 create requests per hour
  message: 'Too many create requests, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: AuthRequest, res: Response) => {
    res.status(429).json({
      error: 'Too many create requests',
      message: 'You have exceeded the 10 create requests per hour limit!',
      retryAfter: Math.ceil(req.rateLimit?.resetTime ? (new Date(req.rateLimit.resetTime).getTime() - Date.now()) / 1000 : 0),
    });
  },
});

// Rate limiter for uploads
export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // Limit each IP to 20 uploads per hour
  message: 'Too many upload requests, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: AuthRequest, res: Response) => {
    res.status(429).json({
      error: 'Too many upload requests',
      message: 'You have exceeded the 20 upload requests per hour limit!',
      retryAfter: Math.ceil(req.rateLimit?.resetTime ? (new Date(req.rateLimit.resetTime).getTime() - Date.now()) / 1000 : 0),
    });
  },
});
