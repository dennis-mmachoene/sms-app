import { Router } from 'express';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import { register, login, refresh, logout, me, verifyEmail } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/errors.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'error', code: 'RATE_LIMIT', message: 'Too many auth requests; please try again later.' },
});

router.post(
  '/register',
  authLimiter,
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('firstName').trim().isLength({ min: 1, max: 80 }),
    body('lastName').trim().isLength({ min: 1, max: 80 }),
    body('phone').optional().trim().isLength({ min: 7, max: 20 }),
  ],
  handleValidationErrors,
  register
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 1 }),
  ],
  handleValidationErrors,
  login
);

router.post('/refresh', refresh);
router.post('/logout', logout);
router.post('/verify-email', [body('token').notEmpty()], handleValidationErrors, verifyEmail);
router.get('/me', authenticateToken, me);

export default router;
