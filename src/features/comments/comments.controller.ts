import { Response } from 'express';
import { CommentsService } from './comments.service.js';
import { AuthRequest } from '../../types/index.js';

const commentsService = new CommentsService();

export class CommentsController {
  async getCommentsByPost(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { postId } = req.params;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const result = await commentsService.getCommentsByPost(postId, page, limit);
      res.json(result);
    } catch (error) {
      if (error instanceof Error && error.message === 'Post not found') {
        res.status(404).json({ error: 'Post not found' });
        return;
      }
      console.error('Get comments error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async createComment(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { postId } = req.params;
      const { content, parentId } = req.body;

      const comment = await commentsService.createComment({
        content,
        postId,
        authorId: req.user!.id,
        parentId,
      });

      res.status(201).json(comment);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Post not found') {
          res.status(404).json({ error: 'Post not found' });
          return;
        }
        if (error.message === 'Parent comment not found') {
          res.status(404).json({ error: 'Parent comment not found' });
          return;
        }
      }
      console.error('Create comment error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async updateComment(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { content } = req.body;

      const comment = await commentsService.updateComment(id, content, req.user!.id, req.user!.role === 'ADMIN');
      res.json(comment);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Comment not found') {
          res.status(404).json({ error: 'Comment not found' });
          return;
        }
        if (error.message === 'Not authorized to edit this comment') {
          res.status(403).json({ error: 'Not authorized to edit this comment' });
          return;
        }
        if (error.message.includes('Content')) {
          res.status(400).json({ error: error.message });
          return;
        }
      }
      console.error('Update comment error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async deleteComment(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await commentsService.deleteComment(id, req.user!.id, req.user!.role === 'ADMIN');
      res.json(result);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Comment not found') {
          res.status(404).json({ error: 'Comment not found' });
          return;
        }
        if (error.message === 'Not authorized to delete this comment') {
          res.status(403).json({ error: 'Not authorized to delete this comment' });
          return;
        }
      }
      console.error('Delete comment error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getCommentsByUser(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const result = await commentsService.getCommentsByUser(userId, page, limit);
      res.json(result);
    } catch (error) {
      if (error instanceof Error && error.message === 'User not found') {
        res.status(404).json({ error: 'User not found' });
        return;
      }
      console.error('Get user comments error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}
