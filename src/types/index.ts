import { Request } from 'express';

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  role: 'USER' | 'ADMIN';
  avatar: string | null;
  bio: string | null;
}

export interface RateLimitInfo {
  limit: number;
  current: number;
  remaining: number;
  resetTime?: Date;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
  rateLimit?: RateLimitInfo;
}

export interface PaginationQuery {
  page?: string;
  limit?: string;
  search?: string;
  tag?: string;
  author?: string;
  role?: 'USER' | 'ADMIN';
}

export interface PaginationResponse {
  page: number;
  limit: number;
  total: number;
  pages: number;
}
