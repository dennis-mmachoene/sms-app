import { Router } from 'express';
import { body } from 'express-validator';
import { authenticateToken, authorizeRole } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/errors.js';
import {
  getLearnerProgress, recordMark, updateMark, getMarkableLearners, downloadReportCard,
} from '../controllers/progressController.js';

const router = Router();

// /markable is the canonical name used by the client; /learners-for-marking
// is kept as an alias for backward compatibility.
router.get('/markable',              authenticateToken, authorizeRole('teacher', 'admin'), getMarkableLearners);
router.get('/learners-for-marking',  authenticateToken, authorizeRole('teacher', 'admin'), getMarkableLearners);

router.get('/:learnerId/report-card', authenticateToken, downloadReportCard);
router.get('/:learnerId',             authenticateToken, getLearnerProgress);

router.post(
  '/',
  authenticateToken,
  authorizeRole('teacher', 'admin'),
  [
    body('learnerId').isInt(),
    body('subjectId').isInt(),
    body('term').isInt({ min: 1, max: 4 }),
    body('academicYear').isInt({ min: 2020, max: 2099 }),
    body('mark').isFloat({ min: 0, max: 100 }),
  ],
  handleValidationErrors,
  recordMark
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRole('teacher', 'admin'),
  [body('mark').optional().isFloat({ min: 0, max: 100 })],
  handleValidationErrors,
  updateMark
);

export default router;
