import { Router } from 'express';
import { body } from 'express-validator';
import * as vocabularyController from '../controllers/vocabulary.controller';
import { runValidation } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All vocabulary routes require authentication
router.use(authenticate);

// POST /api/vocabulary - Save new word (FR13)
router.post(
  '/',
  runValidation([
    body('word').notEmpty().withMessage('Word is required'),
    body('definition').notEmpty().withMessage('Definition is required'),
    body('example').optional().isString(),
    body('learnedInSession').optional().isString()
  ]),
  vocabularyController.addWord
);

// GET /api/vocabulary - Get vocabulary list (FR13)
router.get('/', vocabularyController.getVocabulary);

// PUT /api/vocabulary/:id - Update vocabulary item (FR13)
router.put(
  '/:id',
  runValidation([
    body('word').optional().notEmpty(),
    body('definition').optional().notEmpty(),
    body('example').optional().isString(),
    body('reviewed').optional().isBoolean()
  ]),
  vocabularyController.updateWord
);

// DELETE /api/vocabulary/:id - Delete vocabulary item (FR13)
router.delete('/:id', vocabularyController.deleteWord);

// GET /api/vocabulary/learned-in-session/:sessionId - Get words from session (FR13)
router.get('/session/:sessionId', vocabularyController.getWordsFromSession);

export default router;




