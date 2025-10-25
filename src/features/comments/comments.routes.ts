import { Router } from 'express';
import { CommentsController } from './comments.controller.js';
import { authenticate } from '../../shared/middleware/auth.middleware.js';
import { commentValidation } from '../../shared/middleware/validation.middleware.js';

const router = Router();
const commentsController = new CommentsController();

/**
 * @swagger
 * /api/comments/{id}:
 *   put:
 *     summary: Update a comment
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               content:
 *                 type: string
 *     responses:
 *       200:
 *         description: Comment updated
 */
router.put('/:id', authenticate, (req, res) => commentsController.updateComment(req, res));

/**
 * @swagger
 * /api/comments/{id}:
 *   delete:
 *     summary: Delete a comment
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Comment deleted
 */
router.delete('/:id', authenticate, (req, res) => commentsController.deleteComment(req, res));

export default router;
