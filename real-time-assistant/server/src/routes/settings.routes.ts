import { Router } from 'express';
import { body } from 'express-validator';
import * as settingsController from '../controllers/settings.controller';
import { runValidation } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All settings routes require authentication
router.use(authenticate);

// GET /api/settings - Get user settings (FR15, FR19)
router.get('/', settingsController.getSettings);

// PUT /api/settings - Update general settings (FR15, FR19)
router.put(
  '/',
  runValidation([
    body('language').optional().isIn(['en', 'tr']),
    body('notifications').optional().isBoolean()
  ]),
  settingsController.updateSettings
);

// PUT /api/settings/voice - Update AI voice settings (FR11)
router.put(
  '/voice',
  runValidation([
    body('accent').optional().isIn(['us', 'uk', 'au', 'neutral']),
    body('speed').optional().isFloat({ min: 0.5, max: 2.0 }),
    body('pitch').optional().isFloat({ min: 0.5, max: 2.0 })
  ]),
  settingsController.updateVoiceSettings
);

// PUT /api/settings/audio - Update audio settings (FR15)
router.put(
  '/audio',
  runValidation([
    body('microphoneSensitivity').optional().isInt({ min: 0, max: 100 }),
    body('echoCancellation').optional().isBoolean(),
    body('noiseReduction').optional().isBoolean(),
    body('autoGainControl').optional().isBoolean()
  ]),
  settingsController.updateAudioSettings
);

// GET /api/settings/audio - Get audio settings (FR15)
router.get('/audio', settingsController.getAudioSettings);

export default router;




