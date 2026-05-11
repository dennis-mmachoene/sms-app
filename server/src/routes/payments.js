import { Router } from 'express';
import { body } from 'express-validator';
import { authenticateToken, authorizeRole } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/errors.js';
import {
  initiatePayment, paymentWebhook, paymentHistory, listAllPayments, downloadReceipt,
} from '../controllers/paymentController.js';

const router = Router();

router.post(
  '/initiate',
  authenticateToken,
  authorizeRole('parent'),
  // Type is normalised in the controller (accepts `type` or `paymentType`,
  // any case, with a small alias map).  We only validate `amount` here.
  [body('amount').isFloat({ min: 0.01 })],
  handleValidationErrors,
  initiatePayment
);

// Webhook is unauthenticated (real gateways post here). Production: verify signature header.
router.post('/webhook', paymentWebhook);

router.get('/history/:userId', authenticateToken, paymentHistory);
router.get('/all', authenticateToken, authorizeRole('admin'), listAllPayments);
router.get('/receipt/:paymentId', authenticateToken, downloadReceipt);

export default router;
