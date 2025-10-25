import { Response, NextFunction } from 'express';
import { PostsService } from './posts.service.js';
import { AuthRequest } from '../../types/index.js';

const postsService = new PostsService();

export class PostsController {
  async getPosts(req: AuthRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = (req.query.search as string) || '';
      const tag = (req.query.tag as string) || '';
      const authorId = (req.query.author as string) || '';

      const result = await postsService.getPosts({
        page,
        limit,
        search,
        tag,
        authorId,
        includeUnpublished: req.user?.role === 'ADMIN',
      });

      res.json(result);
    } catch (error) {
      console.error('Get posts error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getPostBySlug(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { slug } = req.params;
      const post = await postsService.getPostBySlug(slug, req.user?.id, req.user?.role === 'ADMIN');
      res.json(post);
    } catch (error) {
      if (error instanceof Error && error.message === 'Post not found') {
        res.status(404).json({ error: 'Post not found' });
        return;
      }
      console.error('Get post error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async createPost(req: AuthRequest, res: Response): Promise<void> {
    try {
      const post = await postsService.createPost({
        ...req.body,
        authorId: req.user!.id,
      });
      res.status(201).json(post);
    } catch (error) {
      console.error('Create post error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async updatePost(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const post = await postsService.updatePost(id, req.body, req.user!.id, req.user!.role === 'ADMIN');
      res.json(post);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Post not found') {
          res.status(404).json({ error: 'Post not found' });
          return;
        }
        if (error.message === 'Not authorized to edit this post') {
          res.status(403).json({ error: 'Not authorized to edit this post' });
          return;
        }
      }
      console.error('Update post error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async deletePost(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const result = await postsService.deletePost(id, req.user!.id, req.user!.role === 'ADMIN');
      res.json(result);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Post not found') {
          res.status(404).json({ error: 'Post not found' });
          return;
        }
        if (error.message === 'Not authorized to delete this post') {
          res.status(403).json({ error: 'Not authorized to delete this post' });
          return;
        }
      }
      console.error('Delete post error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getPostsByAuthor(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { username } = req.params;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const result = await postsService.getPostsByAuthor(
        username,
        page,
        limit,
        req.user?.role === 'ADMIN'
      );

      res.json(result);
    } catch (error) {
      if (error instanceof Error && error.message === 'Author not found') {
        res.status(404).json({ error: 'Author not found' });
        return;
      }
      console.error('Get posts by author error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}
