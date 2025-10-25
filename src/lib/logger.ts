import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

// Custom log format for console
const consoleFormat = printf(({ level, message, timestamp, stack, ...metadata }) => {
  let msg = `${timestamp} [${level}]: ${message}`;

  // Add stack trace for errors
  if (stack) {
    msg += `\n${stack}`;
  }

  // Add metadata if present
  const metadataKeys = Object.keys(metadata);
  if (metadataKeys.length > 0) {
    msg += `\n${JSON.stringify(metadata, null, 2)}`;
  }

  return msg;
});

// Create logs directory if it doesn't exist
const logsDir = path.join(process.cwd(), 'logs');

// Configure transports based on environment
const transports: winston.transport[] = [];

// Console transport (always enabled)
transports.push(
  new winston.transports.Console({
    format: combine(
      colorize(),
      timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      errors({ stack: true }),
      consoleFormat
    ),
  })
);

// File transports (disabled in test environment)
if (process.env.NODE_ENV !== 'test') {
  // Error logs - rotated daily, kept for 30 days
  transports.push(
    new DailyRotateFile({
      filename: path.join(logsDir, 'error-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxFiles: '30d',
      maxSize: '20m',
      format: combine(
        timestamp(),
        errors({ stack: true }),
        json()
      ),
    })
  );

  // Combined logs - rotated daily, kept for 14 days
  transports.push(
    new DailyRotateFile({
      filename: path.join(logsDir, 'combined-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxFiles: '14d',
      maxSize: '20m',
      format: combine(
        timestamp(),
        errors({ stack: true }),
        json()
      ),
    })
  );

  // HTTP logs - rotated daily, kept for 7 days
  transports.push(
    new DailyRotateFile({
      filename: path.join(logsDir, 'http-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      level: 'http',
      maxFiles: '7d',
      maxSize: '20m',
      format: combine(
        timestamp(),
        json()
      ),
    })
  );
}

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  levels: winston.config.npm.levels,
  transports,
  // Don't exit on handled exceptions
  exitOnError: false,
});

// Create a stream object for Morgan HTTP logger
export const httpLogStream = {
  write: (message: string) => {
    logger.http(message.trim());
  },
};

// Helper methods for common logging patterns
export const loggers = {
  // Database operations
  db: {
    query: (operation: string, model: string, duration?: number) => {
      logger.debug('Database query', { operation, model, duration });
    },
    error: (operation: string, model: string, error: Error) => {
      logger.error('Database error', { operation, model, error: error.message, stack: error.stack });
    },
  },

  // Cache operations
  cache: {
    hit: (key: string) => {
      logger.debug('Cache hit', { key });
    },
    miss: (key: string) => {
      logger.debug('Cache miss', { key });
    },
    set: (key: string, ttl?: number) => {
      logger.debug('Cache set', { key, ttl });
    },
    delete: (key: string) => {
      logger.debug('Cache delete', { key });
    },
    error: (operation: string, key: string, error: Error) => {
      logger.error('Cache error', { operation, key, error: error.message });
    },
  },

  // Authentication operations
  auth: {
    login: (userId: string, email: string) => {
      logger.info('User login', { userId, email });
    },
    logout: (userId: string) => {
      logger.info('User logout', { userId });
    },
    register: (userId: string, email: string) => {
      logger.info('User registered', { userId, email });
    },
    failed: (email: string, reason: string) => {
      logger.warn('Authentication failed', { email, reason });
    },
  },

  // File operations
  file: {
    upload: (userId: string, filename: string, size: number) => {
      logger.info('File uploaded', { userId, filename, size });
    },
    delete: (userId: string, filename: string) => {
      logger.info('File deleted', { userId, filename });
    },
    error: (operation: string, filename: string, error: Error) => {
      logger.error('File operation error', { operation, filename, error: error.message });
    },
  },

  // Email operations
  email: {
    sent: (to: string, subject: string) => {
      logger.info('Email sent', { to, subject });
    },
    failed: (to: string, subject: string, error: Error) => {
      logger.error('Email send failed', { to, subject, error: error.message });
    },
  },

  // API requests
  api: {
    request: (method: string, path: string, userId?: string) => {
      logger.http('API request', { method, path, userId });
    },
    response: (method: string, path: string, statusCode: number, duration: number) => {
      logger.http('API response', { method, path, statusCode, duration });
    },
    error: (method: string, path: string, error: Error, userId?: string) => {
      logger.error('API error', { method, path, userId, error: error.message, stack: error.stack });
    },
  },
};

export default logger;
