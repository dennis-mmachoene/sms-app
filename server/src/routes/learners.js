import { Router } from 'express';
import { authenticateToken, authorizeRole } from '../middleware/auth.js';
import { listLearners, getLearner, updateLearner, getMyChildren } from '../controllers/learnerController.js';

const router = Router();

router.get('/me/children', authenticateToken, authorizeRole('parent'), getMyChildren);
router.get('/', authenticateToken, listLearners);
router.get('/:id', authenticateToken, getLearner);
router.put('/:id', authenticateToken, authorizeRole('admin'), updateLearner);

export default router;
