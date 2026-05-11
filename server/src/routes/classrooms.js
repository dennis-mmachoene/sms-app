import { Router } from 'express';
import { authenticateToken, authorizeRole } from '../middleware/auth.js';
import {
  listClassrooms, getClassroom,
  createClassroom, updateClassroom, deleteClassroom,
  addTeacherAssignment, removeTeacherAssignment,
  reassignLearner,
} from '../controllers/classroomController.js';

const router = Router();

// Read endpoints — admin AND teacher (teachers may want to see their classes)
router.get('/',     authenticateToken, authorizeRole('admin', 'teacher'), listClassrooms);
router.get('/:id',  authenticateToken, authorizeRole('admin', 'teacher'), getClassroom);

// Mutations — admin only.  isOverflow flag inside the body further narrows
// to the principal (enforced in the controller).
router.post('/',           authenticateToken, authorizeRole('admin'), createClassroom);
router.patch('/:id',       authenticateToken, authorizeRole('admin'), updateClassroom);
router.delete('/:id',      authenticateToken, authorizeRole('admin'), deleteClassroom);

// Teacher-subject assignments scoped to a classroom
router.post('/:id/teacher-assignments',
  authenticateToken, authorizeRole('admin'), addTeacherAssignment);
router.delete('/:classroomId/teacher-assignments/:assignmentId',
  authenticateToken, authorizeRole('admin'), removeTeacherAssignment);

// Learner reassignment lives here because the validation belongs to the
// classroom domain (capacity + stream-signature checks).
router.patch('/learners/:id/classroom',
  authenticateToken, authorizeRole('admin'), reassignLearner);

export default router;
