import { Response } from 'express';
import { UsersService } from './users.service.js';
import { AuthRequest } from '../../types/index.js';

const usersService = new UsersService();

export class UsersController {
  async getUsers(req: AuthRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = (req.query.search as string) || '';
      const role = (req.query.role as string) || '';

      const result = await usersService.getUsers(page, limit, search, role);
      res.json(result);
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const user = await usersService.getUserProfile(req.user!.id);
      res.json(user);
    } catch (error) {
      if (error instanceof Error && error.message === 'User not found') {
        res.status(404).json({ error: 'User not found' });
        return;
      }
      console.error('Get profile error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getUserById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      // Check if ID is a username or UUID
      const user = id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
        ? await usersService.getUserById(id)
        : await usersService.getUserByUsername(id);

      res.json(user);
    } catch (error) {
      if (error instanceof Error && error.message === 'User not found') {
        res.status(404).json({ error: 'User not found' });
        return;
      }
      console.error('Get user error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async updateProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const user = await usersService.updateProfile(req.user!.id, req.body);
      res.json(user);
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async changePassword(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        res.status(400).json({ error: 'Current password and new password are required' });
        return;
      }

      const result = await usersService.changePassword(req.user!.id, { currentPassword, newPassword });
      res.json(result);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Current password is incorrect') {
          res.status(400).json({ error: error.message });
          return;
        }
        if (error.message.includes('password must be')) {
          res.status(400).json({ error: error.message });
          return;
        }
      }
      console.error('Change password error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async updateUserRole(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { role } = req.body;

      const user = await usersService.updateUserRole(id, role, req.user!.id);
      res.json(user);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('Invalid role') || error.message.includes('Cannot change')) {
          res.status(400).json({ error: error.message });
          return;
        }
        if (error.message === 'User not found') {
          res.status(404).json({ error: error.message });
          return;
        }
      }
      console.error('Update user role error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async deleteUser(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const result = await usersService.deleteUser(id, req.user!.id);
      res.json(result);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Cannot delete your own account') {
          res.status(400).json({ error: error.message });
          return;
        }
        if (error.message === 'User not found') {
          res.status(404).json({ error: error.message });
          return;
        }
      }
      console.error('Delete user error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}
