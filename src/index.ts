import app from './app.js';
import redisClient from './lib/redis.js';
import logger, { logStartup, logShutdown } from './shared/middleware/logging.middleware.js';

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    // Connect to Redis (optional, won't crash if fails)
    await redisClient.connect();

    app.listen(PORT, () => {
      logStartup(PORT);
    });
  } catch (error) {
    logger.error('Failed to start server:', error as Error);
    process.exit(1);
  }
}

// Graceful shutdown handlers
const shutdown = (signal: string) => {
  logShutdown(signal);

  redisClient.disconnect()
    .then(() => {
      logger.info('Redis disconnected');
      process.exit(0);
    })
    .catch((err) => {
      logger.error('Error during shutdown:', err);
      process.exit(1);
    });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start();
