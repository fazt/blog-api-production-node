import { Request, Response, NextFunction, RequestHandler } from 'express';
import { z, ZodError } from 'zod';

const handleValidationErrors = (schema: z.ZodSchema): RequestHandler => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      schema.parse({
        body: req.body,
        params: req.params,
        query: req.query,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          error: 'Validation failed',
          details: error.errors.map((err) => ({
            field: err.path.join('.'),
            message: err.message,
          })),
        });
        return;
      }
      next(error);
    }
  };
};

const registerSchema = z.object({
  body: z.object({
    email: z.string().email('Please provide a valid email').toLowerCase(),
    username: z
      .string()
      .min(3, 'Username must be at least 3 characters')
      .max(20, 'Username must be maximum 20 characters')
      .regex(/^[a-zA-Z0-9_]+$/, 'Username must contain only letters, numbers, and underscores'),
    firstName: z
      .string()
      .min(2, 'First name must be at least 2 characters')
      .max(50, 'First name must be maximum 50 characters')
      .trim(),
    lastName: z
      .string()
      .min(2, 'Last name must be at least 2 characters')
      .max(50, 'Last name must be maximum 50 characters')
      .trim(),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  }),
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Please provide a valid email').toLowerCase(),
    password: z.string().min(1, 'Password is required'),
  }),
});

const postSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').max(200, 'Title must be maximum 200 characters').trim(),
    content: z.string().min(1, 'Content is required'),
    excerpt: z.string().max(500, 'Excerpt must be maximum 500 characters').optional(),
    published: z.boolean().optional(),
    tags: z.array(z.string()).optional(),
  }),
});

const commentSchema = z.object({
  body: z.object({
    content: z
      .string()
      .min(1, 'Comment content is required')
      .max(1000, 'Comment must be maximum 1000 characters')
      .trim(),
    parentId: z.string().optional(),
  }),
  params: z.object({
    postId: z.string().min(1, 'Post ID is required'),
  }),
});

const userUpdateSchema = z.object({
  body: z.object({
    firstName: z
      .string()
      .min(2, 'First name must be at least 2 characters')
      .max(50, 'First name must be maximum 50 characters')
      .trim()
      .optional(),
    lastName: z
      .string()
      .min(2, 'Last name must be at least 2 characters')
      .max(50, 'Last name must be maximum 50 characters')
      .trim()
      .optional(),
    bio: z.string().max(500, 'Bio must be maximum 500 characters').optional(),
  }),
});

const paginationSchema = z.object({
  query: z.object({
    page: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : 1))
      .refine((val) => val > 0, 'Page must be a positive integer'),
    limit: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : 10))
      .refine((val) => val > 0 && val <= 100, 'Limit must be between 1 and 100'),
    search: z.string().optional(),
    tag: z.string().optional(),
    author: z.string().optional(),
    role: z.enum(['USER', 'ADMIN']).optional(),
  }),
});

export const registerValidation = handleValidationErrors(registerSchema);
export const loginValidation = handleValidationErrors(loginSchema);
export const postValidation = handleValidationErrors(postSchema);
export const commentValidation = handleValidationErrors(commentSchema);
export const userUpdateValidation = handleValidationErrors(userUpdateSchema);
export const paginationValidation = handleValidationErrors(paginationSchema);
