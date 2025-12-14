import { Router } from 'express';
import { body } from 'express-validator';
import * as reportsController from '../controllers/reports.controller';
import { runValidation } from '../middleware/validation.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All report routes require authentication
router.use(authenticate);

// POST /api/reports/generate - Generate progress report (FR23)
router.post(
  '/generate',
  runValidation([
    body('type').isIn(['weekly', 'monthly', 'custom']),
    body('startDate').optional().isISO8601(),
    body('endDate').optional().isISO8601()
  ]),
  reportsController.generateReport
);

// GET /api/reports/weekly - Get weekly report (FR23, FR24)
router.get('/weekly', reportsController.getWeeklyReport);

// GET /api/reports/monthly - Get monthly report (FR23, FR24)
router.get('/monthly', reportsController.getMonthlyReport);

// GET /api/reports/:id - Get specific report (FR24)
router.get('/:id', reportsController.getReport);

// GET /api/reports/history - Get all reports (FR24)
router.get('/', reportsController.getHistory);

export default router;




