import { Router } from 'express';
import { body } from 'express-validator';
import * as userController from '../controllers/user.controller';
import { runValidation } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// GET /api/user/profile - Get user profile (FR1)
router.get('/profile', userController.getProfile);

// PUT /api/user/profile - Update user profile (FR1)
router.put(
  '/profile',
  runValidation([
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('email').optional().isEmail().withMessage('Valid email is required')
  ]),
  userController.updateProfile
);

// DELETE /api/user/account - Delete user account (FR1)
router.delete('/account', userController.deleteAccount);

// GET /api/user/streaks - Get daily speaking streaks (FR7)
router.get('/streaks', userController.getStreaks);

// GET /api/user/milestones - Get achievement milestones (FR7)
router.get('/milestones', userController.getMilestones);

export default router;




