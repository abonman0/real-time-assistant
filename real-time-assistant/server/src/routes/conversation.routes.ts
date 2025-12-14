import { Router } from 'express';
import { body } from 'express-validator';
import * as conversationController from '../controllers/conversation.controller';
import { runValidation } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication (no guest support)
router.use(authenticate);

// POST /api/conversation/start - Start conversation session (FR4)
router.post(
  '/start',
  runValidation([
    body('practiceMode').isIn(['daily-conversation', 'job-interview', 'academic-instructor']),
    body('mode').optional().isIn(['free', 'guided'])
  ]),
  conversationController.startConversation
);

// POST /api/conversation/end - End conversation session (FR4)
router.post('/:id/end', conversationController.endConversation);

// PUT /api/conversation/:id/mode - Switch conversation mode (FR18)
router.put(
  '/:id/mode',
  runValidation([
    body('mode').isIn(['free', 'guided'])
  ]),
  conversationController.switchMode
);

// GET /api/conversation/:id - Get conversation details (FR7)
router.get('/:id', conversationController.getConversation);

// GET /api/conversation/history - Get conversation history (FR7)
router.get('/', conversationController.getHistory);

// GET /api/conversation/:id/recording - Get audio recording URL (FR7)
router.get('/:id/recording', conversationController.getRecording);

// GET /api/conversation/example-questions - Get example questions (FR22)
router.get('/examples/questions', conversationController.getExampleQuestions);

export default router;

