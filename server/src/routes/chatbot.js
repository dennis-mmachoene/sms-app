import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { body } from 'express-validator';
import { optionalAuth } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/errors.js';
import { chat } from '../controllers/chatbotController.js';

const router = Router();

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { status: 'error', code: 'RATE_LIMIT', message: 'Too many chat messages; slow down a moment.' },
});

// Chatbot is available to guests on the landing page.  optionalAuth attaches
// a user to req.user if a valid token is present, but never blocks the call.
router.post(
  '/',
  optionalAuth,
  chatLimiter,
  [body('messages').isArray({ min: 1 })],
  handleValidationErrors,
  chat
);

export default router;
