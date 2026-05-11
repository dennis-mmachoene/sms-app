import { Router } from 'express';
import { body } from 'express-validator';
import { authenticateToken, authorizeRole } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/errors.js';
import { upload, multerErrorHandler } from '../middleware/upload.js';
import {
  createTrip, listTrips, getTrip, updateTrip, assignLearners,
  submitConsent, getTripAttendance, markAttendance, listTripsForParent,
} from '../controllers/tripController.js';

const router = Router();

router.post(
  '/',
  authenticateToken,
  authorizeRole('admin'),
  [
    body('name').trim().isLength({ min: 3, max: 150 }),
    body('venue').trim().isLength({ min: 2, max: 200 }),
    body('tripDate').isISO8601(),
    body('cost').isFloat({ min: 0 }),
    body('coordinatorTeacherId').isInt(),
  ],
  handleValidationErrors,
  createTrip
);

router.get('/', authenticateToken, listTrips);
router.get('/parent/me', authenticateToken, authorizeRole('parent'), listTripsForParent);
router.get('/:id', authenticateToken, getTrip);
router.put('/:id', authenticateToken, authorizeRole('admin'), updateTrip);
router.post('/:id/assign', authenticateToken, authorizeRole('admin'), assignLearners);
router.post(
  '/:id/consent',
  authenticateToken,
  authorizeRole('parent'),
  upload.single('consentForm'),
  multerErrorHandler,
  submitConsent
);
router.get('/:id/attendance', authenticateToken, authorizeRole('teacher', 'admin'), getTripAttendance);
router.post('/:id/attendance', authenticateToken, authorizeRole('teacher', 'admin'), markAttendance);

export default router;
