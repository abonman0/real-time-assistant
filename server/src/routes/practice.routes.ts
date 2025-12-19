import { Router } from 'express';
import * as practiceController from '../controllers/practice.controller';

const router = Router();

// GET /api/practice-modes - Get all practice modes (FR3)
router.get('/', practiceController.getAllModes);

// GET /api/practice-modes/:level - Get modes by CEFR level (FR8)
router.get('/:level', practiceController.getModesByLevel);

export default router;




