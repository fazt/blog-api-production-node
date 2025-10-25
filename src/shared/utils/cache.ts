import redisClient from '../../lib/redis.js';
import { loggers } from '../../lib/logger.js';

export class CacheManager {
  private defaultTTL: number;

  constructor() {
    this.defaultTTL = parseInt(process.env.REDIS_TTL || '3600');
  }

  /**
   * Get cached data
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const data = await redisClient.get(key);
      if (!data) {
        loggers.cache.miss(key);
        return null;
      }

      loggers.cache.hit(key);
      return JSON.parse(data) as T;
    } catch (error) {
      loggers.cache.error('GET', key, error as Error);
      return null;
    }
  }

  /**
   * Set cache data
   */
  async set(key: string, value: any, ttl?: number): Promise<boolean> {
    try {
      const serialized = JSON.stringify(value);
      const finalTTL = ttl || this.defaultTTL;
      const result = await redisClient.set(key, serialized, finalTTL);
      loggers.cache.set(key, finalTTL);
      return result;
    } catch (error) {
      loggers.cache.error('SET', key, error as Error);
      return false;
    }
  }

  /**
   * Delete cache by key(s)
   */
  async delete(key: string | string[]): Promise<boolean> {
    try {
      const result = await redisClient.del(key);
      const keyStr = Array.isArray(key) ? key.join(', ') : key;
      loggers.cache.delete(keyStr);
      return result;
    } catch (error) {
      loggers.cache.error('DELETE', Array.isArray(key) ? key.join(', ') : key, error as Error);
      return false;
    }
  }

  /**
   * Delete cache by pattern
   */
  async deleteByPattern(pattern: string): Promise<boolean> {
    try {
      const keys = await redisClient.keys(pattern);
      if (keys.length > 0) {
        const result = await redisClient.del(keys);
        loggers.cache.delete(`${pattern} (${keys.length} keys)`);
        return result;
      }
      return true;
    } catch (error) {
      loggers.cache.error('DELETE_BY_PATTERN', pattern, error as Error);
      return false;
    }
  }

  /**
   * Clear all cache
   */
  async clear(): Promise<boolean> {
    try {
      const result = await redisClient.flushAll();
      loggers.cache.delete('ALL');
      return result;
    } catch (error) {
      loggers.cache.error('CLEAR', 'ALL', error as Error);
      return false;
    }
  }

  /**
   * Get or Set pattern (cache-aside)
   */
  async getOrSet<T>(
    key: string,
    fetchFunction: () => Promise<T>,
    ttl?: number
  ): Promise<T> {
    // Try to get from cache
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    // Fetch fresh data
    const freshData = await fetchFunction();

    // Store in cache
    await this.set(key, freshData, ttl);

    return freshData;
  }

  /**
   * Generate cache key
   */
  generateKey(prefix: string, ...parts: (string | number)[]): string {
    return `${prefix}:${parts.join(':')}`;
  }
}

// Singleton instance
const cacheManager = new CacheManager();

export default cacheManager;

// Cache key prefixes
export const CacheKeys = {
  POST: 'post',
  POSTS: 'posts',
  USER: 'user',
  USERS: 'users',
  COMMENT: 'comment',
  COMMENTS: 'comments',
  TAG: 'tag',
  TAGS: 'tags',
} as const;
