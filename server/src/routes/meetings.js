import { Router } from 'express';
import { body } from 'express-validator';
import { authenticateToken, authorizeRole } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/errors.js';
import { requestMeeting, listMeetings, approveMeeting, rejectMeeting } from '../controllers/meetingController.js';

const router = Router();

router.post(
  '/',
  authenticateToken,
  authorizeRole('parent'),
  [
    body('teacherUserId').isInt(),
    body('learnerId').isInt(),
    body('proposedDate').isISO8601(),
    body('topic').trim().isLength({ min: 3, max: 255 }),
  ],
  handleValidationErrors,
  requestMeeting
);

router.get('/', authenticateToken, listMeetings);
router.patch('/:id/approve', authenticateToken, authorizeRole('teacher'), approveMeeting);
router.patch('/:id/reject', authenticateToken, authorizeRole('teacher'), rejectMeeting);

export default router;
