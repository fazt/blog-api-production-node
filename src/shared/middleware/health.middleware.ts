import { Request, Response } from 'express';
import prisma from '../../lib/prisma.js';
import redisClient from '../../lib/redis.js';
import logger from '../../lib/logger.js';

interface HealthCheckResult {
  status: 'healthy' | 'unhealthy' | 'degraded';
  timestamp: string;
  uptime: number;
  checks: {
    database: HealthStatus;
    redis: HealthStatus;
    memory: HealthStatus;
  };
  version?: string;
}

interface HealthStatus {
  status: 'up' | 'down';
  message?: string;
  responseTime?: number;
}

/**
 * Basic health check endpoint
 * Returns 200 if the service is running
 */
export const healthCheck = async (req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    status: 'OK',
    message: 'Blog API is running',
    timestamp: new Date().toISOString(),
  });
};

/**
 * Detailed health check with database and Redis status
 * Returns comprehensive health information
 */
export const detailedHealthCheck = async (req: Request, res: Response): Promise<void> => {
  const startTime = Date.now();

  const healthCheck: HealthCheckResult = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    checks: {
      database: await checkDatabase(),
      redis: await checkRedis(),
      memory: checkMemory(),
    },
    version: process.env.npm_package_version || '1.0.0',
  };

  // Determine overall status
  const hasDownService = Object.values(healthCheck.checks).some(check => check.status === 'down');
  healthCheck.status = hasDownService ? 'degraded' : 'healthy';

  const statusCode = healthCheck.status === 'healthy' ? 200 : 503;

  logger.debug('Health check performed', {
    status: healthCheck.status,
    duration: Date.now() - startTime,
  });

  res.status(statusCode).json(healthCheck);
};

/**
 * Check database connection
 */
async function checkDatabase(): Promise<HealthStatus> {
  const startTime = Date.now();

  try {
    await prisma.$queryRaw`SELECT 1`;

    return {
      status: 'up',
      responseTime: Date.now() - startTime,
    };
  } catch (error) {
    logger.error('Database health check failed:', error as Error);

    return {
      status: 'down',
      message: 'Database connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

/**
 * Check Redis connection
 */
async function checkRedis(): Promise<HealthStatus> {
  const startTime = Date.now();

  try {
    await redisClient.get('health_check');

    return {
      status: 'up',
      responseTime: Date.now() - startTime,
    };
  } catch (error) {
    logger.warn('Redis health check failed:', error as Error);

    return {
      status: 'down',
      message: 'Redis connection failed',
      responseTime: Date.now() - startTime,
    };
  }
}

/**
 * Check memory usage
 */
function checkMemory(): HealthStatus {
  const memoryUsage = process.memoryUsage();
  const heapUsedMB = Math.round(memoryUsage.heapUsed / 1024 / 1024);
  const heapTotalMB = Math.round(memoryUsage.heapTotal / 1024 / 1024);
  const memoryPercentage = (heapUsedMB / heapTotalMB) * 100;

  // Warn if memory usage is above 80%
  if (memoryPercentage > 80) {
    logger.warn('High memory usage detected', {
      heapUsed: `${heapUsedMB}MB`,
      heapTotal: `${heapTotalMB}MB`,
      percentage: `${memoryPercentage.toFixed(2)}%`,
    });
  }

  return {
    status: 'up',
    message: `${heapUsedMB}MB / ${heapTotalMB}MB (${memoryPercentage.toFixed(2)}%)`,
  };
}

/**
 * Readiness probe - checks if the service is ready to accept traffic
 * Returns 200 only if all critical services are available
 */
export const readinessCheck = async (req: Request, res: Response): Promise<void> => {
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: 'ready',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error('Readiness check failed:', error as Error);

    res.status(503).json({
      status: 'not ready',
      message: 'Service is not ready to accept traffic',
      timestamp: new Date().toISOString(),
    });
  }
};

/**
 * Liveness probe - checks if the service is alive
 * Returns 200 if the process is running
 */
export const livenessCheck = async (req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    status: 'alive',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
};
