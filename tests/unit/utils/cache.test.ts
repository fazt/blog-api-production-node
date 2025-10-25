import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CacheManager } from '../../../src/shared/utils/cache.js';

describe('CacheManager', () => {
  let cacheManager: CacheManager;

  beforeEach(() => {
    cacheManager = new CacheManager();
  });

  describe('generateKey', () => {
    it('should generate cache key with prefix and parts', () => {
      const key = cacheManager.generateKey('posts', 1, 10, 'search');
      expect(key).toBe('posts:1:10:search');
    });

    it('should handle single part', () => {
      const key = cacheManager.generateKey('user', 123);
      expect(key).toBe('user:123');
    });

    it('should handle multiple types', () => {
      const key = cacheManager.generateKey('posts', 'all', 1, true);
      expect(key).toBe('posts:all:1:true');
    });
  });
});
