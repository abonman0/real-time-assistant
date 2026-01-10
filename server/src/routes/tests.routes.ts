import { Router } from 'express';
import { body } from 'express-validator';
import * as testsController from '../controllers/tests.controller';
import { runValidation } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All test routes require authentication
router.use(authenticate);

// POST /api/tests/start - Start speaking test (FR10)
router.post(
  '/start',
  runValidation([
    body('testId').notEmpty().withMessage('Test ID is required')
  ]),
  testsController.startTest
);

// POST /api/tests/:id/submit - Submit test (FR10)
router.post(
  '/:id/submit',
  runValidation([
    body('responses').isArray().withMessage('Responses must be an array'),
    body('responses.*.questionId').notEmpty(),
    body('responses.*.audioUrl').notEmpty(),
    body('responses.*.transcript').notEmpty()
  ]),
  testsController.submitTest
);

// GET /api/tests/:id/results - Get test results (FR10)
router.get('/:id/results', testsController.getResults);

// GET /api/tests/history - Get test history (FR10)
router.get('/', testsController.getHistory);

export default router;




