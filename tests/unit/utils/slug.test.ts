import { describe, it, expect } from 'vitest';
import { createSlug } from '../../../src/shared/utils/slug.js';

describe('Slug Utils', () => {
  describe('createSlug', () => {
    it('should convert text to lowercase', () => {
      expect(createSlug('Hello World')).toBe('hello-world');
    });

    it('should replace spaces with hyphens', () => {
      expect(createSlug('This is a test')).toBe('this-is-a-test');
    });

    it('should remove special characters', () => {
      expect(createSlug('Hello@World!')).toBe('helloworld');
    });

    it('should handle multiple consecutive spaces', () => {
      expect(createSlug('Hello    World')).toBe('hello-world');
    });

    it('should remove leading and trailing hyphens', () => {
      expect(createSlug(' Hello World ')).toBe('hello-world');
    });

    it('should handle mixed cases and special characters', () => {
      expect(createSlug('TypeScript & Node.js: Best Practices!')).toBe(
        'typescript-nodejs-best-practices'
      );
    });

    it('should handle numbers correctly', () => {
      expect(createSlug('Top 10 JavaScript Tips')).toBe('top-10-javascript-tips');
    });

    it('should handle empty string', () => {
      expect(createSlug('')).toBe('');
    });

    it('should collapse multiple hyphens into one', () => {
      expect(createSlug('Hello---World')).toBe('hello-world');
    });
  });
});
