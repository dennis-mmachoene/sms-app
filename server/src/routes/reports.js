import { Router } from 'express';
import { authenticateToken, authorizeRole } from '../middleware/auth.js';
import {
  academicReport, paymentsReport, enrolmentReport, tripsReport,
  academicReportXlsx, paymentsReportXlsx, enrolmentReportXlsx, tripsReportXlsx,
} from '../controllers/reportsController.js';

const router = Router();

// JSON dashboards
router.get('/academic', authenticateToken, authorizeRole('admin', 'teacher'), academicReport);
router.get('/payments', authenticateToken, authorizeRole('admin'), paymentsReport);
router.get('/enrolment', authenticateToken, authorizeRole('admin'), enrolmentReport);
router.get('/trips', authenticateToken, authorizeRole('admin', 'teacher'), tripsReport);

// Excel exports — same access rules as the JSON variants
router.get('/academic/export', authenticateToken, authorizeRole('admin', 'teacher'), academicReportXlsx);
router.get('/payments/export', authenticateToken, authorizeRole('admin'), paymentsReportXlsx);
router.get('/enrolment/export', authenticateToken, authorizeRole('admin'), enrolmentReportXlsx);
router.get('/trips/export', authenticateToken, authorizeRole('admin', 'teacher'), tripsReportXlsx);

export default router;
