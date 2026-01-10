import { Router } from 'express';
import * as practiceModuleController from '../controllers/practice.controller';

const router = Router();

// GET /api/practice-modules - Get all practice modules (FR8)
router.get('/', practiceModuleController.getAllModules);

// GET /api/practice-modules/:topic - Get specific module by topic (FR8)
router.get('/:topic', practiceModuleController.getModuleByTopic);

export default router;




