import { Router } from 'express';
import { body } from 'express-validator';
import * as analysisController from '../controllers/analysis.controller';
import { runValidation } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All analysis routes require authentication
router.use(authenticate);

// POST /api/analysis/speech - Analyze speech sample (FR5)
router.post(
  '/speech',
  runValidation([
    body('conversationId').notEmpty().withMessage('Conversation ID is required'),
    body('audioUrl').notEmpty().withMessage('Audio URL is required'),
    body('transcript').optional().isString()
  ]),
  analysisController.analyzeSpeech
);

// POST /api/analysis/pronunciation - Detailed pronunciation analysis (FR5)
router.post(
  '/pronunciation',
  runValidation([
    body('audioUrl').notEmpty().withMessage('Audio URL is required'),
    body('expectedText').optional().isString()
  ]),
  analysisController.analyzePronunciation
);

// POST /api/analysis/grammar - Grammar accuracy check (FR5, FR6)
router.post(
  '/grammar',
  runValidation([
    body('text').notEmpty().withMessage('Text is required')
  ]),
  analysisController.analyzeGrammar
);

// POST /api/audio/quality-check - Background noise detection (FR16)
router.post(
  '/audio/quality-check',
  runValidation([
    body('audioUrl').notEmpty().withMessage('Audio URL is required')
  ]),
  analysisController.checkAudioQuality
);

export default router;




