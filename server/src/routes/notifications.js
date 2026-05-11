import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { listMyNotifications, markRead, markAllRead } from '../controllers/notificationController.js';

const router = Router();

router.get('/', authenticateToken, listMyNotifications);
router.patch('/:id/read', authenticateToken, markRead);
router.patch('/read-all', authenticateToken, markAllRead);

export default router;
