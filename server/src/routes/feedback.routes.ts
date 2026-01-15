import { Router } from 'express';
import { body } from 'express-validator';
import * as feedbackController from '../controllers/feedback.controller';
import { runValidation } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All feedback routes require authentication
router.use(authenticate);

// POST /api/feedback/generate - Generate AI feedback (FR6, FR14)
router.post(
  '/generate',
  runValidation([
    body('conversationId').notEmpty().withMessage('Conversation ID is required'),
    body('analysisId').notEmpty().withMessage('Analysis ID is required'),
    body('type').optional().isIn(['text', 'voice'])
  ]),
  feedbackController.generateFeedback
);

// GET /api/feedback/history - Get feedback history (FR6)
router.get('/history', feedbackController.getFeedbackHistory);

// GET /api/feedback/:id - Get specific feedback (FR6)
router.get('/:id', feedbackController.getFeedback);

// POST /api/feedback/voice - Generate voice feedback (FR14)
router.post(
  '/voice',
  runValidation([
    body('feedbackId').notEmpty().withMessage('Feedback ID is required')
  ]),
  feedbackController.generateVoiceFeedback
);

export default router;




