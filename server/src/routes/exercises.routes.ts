import { Router } from 'express';
import { body } from 'express-validator';
import * as exercisesController from '../controllers/exercises.controller';
import { runValidation } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All exercise routes require authentication
router.use(authenticate);

// GET /api/exercises/suggestions - Get suggested exercises (FR9)
router.get('/suggestions', exercisesController.getSuggestions);

// GET /api/exercises/:id - Get specific exercise (FR9)
router.get('/:id', exercisesController.getExercise);

// POST /api/exercises/:id/complete - Mark exercise completed (FR9)
router.post(
  '/:id/complete',
  runValidation([
    body('score').optional().isFloat({ min: 0, max: 100 }),
    body('feedback').optional().isString()
  ]),
  exercisesController.completeExercise
);

// GET /api/exercises/history - Get completed exercises (FR9)
router.get('/', exercisesController.getHistory);

export default router;




