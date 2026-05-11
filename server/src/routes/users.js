import { Router } from 'express';
import { body } from 'express-validator';
import { authenticateToken, authorizeRole } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/errors.js';
import {
  createUser, listUsers, updateUser, listTeachers, listMyClassTeachers,
} from '../controllers/userController.js';

const router = Router();

router.post(
  '/',
  authenticateToken,
  authorizeRole('admin'),
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
    body('firstName').trim().isLength({ min: 1 }),
    body('lastName').trim().isLength({ min: 1 }),
    body('role').isIn(['teacher', 'admin']),
  ],
  handleValidationErrors,
  createUser
);

router.get('/', authenticateToken, authorizeRole('admin'), listUsers);
router.get('/teachers', authenticateToken, listTeachers);
router.get('/my-class-teachers', authenticateToken, authorizeRole('parent'), listMyClassTeachers);

// Both PATCH and PUT accepted so the existing client (which uses PATCH for
// the "deactivate" toggle) and any direct PUT callers both work.
router.put('/:id',   authenticateToken, authorizeRole('admin'), updateUser);
router.patch('/:id', authenticateToken, authorizeRole('admin'), updateUser);

export default router;
