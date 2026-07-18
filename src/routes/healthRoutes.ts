import { Router } from 'express';
import { getHealth } from '../controllers/healthController';

const router = Router();

/**
 * @route  GET /api/health
 * @desc   Health-check endpoint — verifies the API and MongoDB are responsive
 * @access Public
 */
router.get('/', getHealth);

export default router;
