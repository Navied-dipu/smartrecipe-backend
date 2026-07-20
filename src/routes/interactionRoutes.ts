import { Router } from 'express';
import { logInteraction } from '../controllers/interactionController';
import { requireAuth } from '../middleware/requireAuth';

const router = Router();

/**
 * @route  POST /api/interactions
 * @desc   Log a view/save/cook interaction for the current user
 * @access Protected
 */
router.post('/', requireAuth, logInteraction);

export default router;
