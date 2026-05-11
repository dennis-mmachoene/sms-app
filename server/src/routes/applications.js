import { Router } from 'express';
import { body } from 'express-validator';
import { authenticateToken, authorizeRole } from '../middleware/auth.js';
import { upload, multerErrorHandler } from '../middleware/upload.js';
import { handleValidationErrors } from '../middleware/errors.js';
import {
  submitApplication, listApplications, getApplication, approveApplication, rejectApplication,
} from '../controllers/applicationController.js';

const router = Router();

const documentFields = upload.fields([
  { name: 'birthCertificate', maxCount: 1 },
  { name: 'previousReport', maxCount: 1 },
  { name: 'proofOfResidence', maxCount: 1 },
]);

router.post(
  '/',
  authenticateToken,
  authorizeRole('parent'),
  documentFields,
  multerErrorHandler,
  [
    body('learnerSaId').isLength({ min: 13, max: 13 }).withMessage('SA ID must be 13 digits'),
    body('firstName').trim().isLength({ min: 1, max: 80 }),
    body('lastName').trim().isLength({ min: 1, max: 80 }),
    body('gradeApplyingFor').isInt({ min: 8, max: 12 }),
  ],
  handleValidationErrors,
  submitApplication
);

router.get('/', authenticateToken, listApplications);
router.get('/:id', authenticateToken, getApplication);

// Both PATCH and POST accepted on approve/reject so older client builds keep working.
router.patch('/:id/approve', authenticateToken, authorizeRole('admin'), approveApplication);
router.post('/:id/approve',  authenticateToken, authorizeRole('admin'), approveApplication);

// Validator removed — controller validates the reason itself and accepts
// either `reason`, `rejectionReason`, or `note` as the field name.
router.patch('/:id/reject', authenticateToken, authorizeRole('admin'), rejectApplication);
router.post('/:id/reject',  authenticateToken, authorizeRole('admin'), rejectApplication);

export default router;
