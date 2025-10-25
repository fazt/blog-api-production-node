import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './docs/swagger.js';

import { generalLimiter } from './shared/middleware/rate-limit.middleware.js';
import { httpLogger, requestTimer, errorLogger } from './shared/middleware/logging.middleware.js';
import { healthCheck, detailedHealthCheck, readinessCheck, livenessCheck } from './shared/middleware/health.middleware.js';
import { authRoutes } from './features/auth/index.js';
import { usersRoutes } from './features/users/index.js';
import { postsRoutes } from './features/posts/index.js';
import { commentsRoutes } from './features/comments/index.js';

dotenv.config();

const app = express();

// Request timing (must be first)
app.use(requestTimer);

// HTTP request logging
if (process.env.NODE_ENV !== 'test') {
  app.use(httpLogger);
}

// Security middleware
app.use(helmet());
app.use(cors());

// Rate limiting (apply to all routes)
if (process.env.NODE_ENV !== 'test') {
  app.use(generalLimiter);
}

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use('/uploads', express.static('uploads'));

// API Documentation
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Blog API Documentation',
}));

// Health check endpoints (before other routes, no rate limiting)
app.get('/health', healthCheck);
app.get('/api/health', detailedHealthCheck);
app.get('/api/health/ready', readinessCheck);
app.get('/api/health/live', livenessCheck);

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/comments', commentsRoutes);

// Error logging middleware (before error handler)
app.use(errorLogger);

// Global error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

app.use('*', (req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

export default app;
