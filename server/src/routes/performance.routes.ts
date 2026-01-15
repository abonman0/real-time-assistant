import { Router } from 'express';
import * as performanceController from '../controllers/performance.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All performance routes require authentication
router.use(authenticate);

// GET /api/performance/history - Get performance history (FR17)
router.get('/history', performanceController.getHistory);

// GET /api/performance/stats - Get performance statistics (FR17)
router.get('/stats', performanceController.getStats);

export default router;




