import { Router } from 'express';
import { generateRecipe, getRecommendations } from '../controllers/aiController';
import { requireAuth } from '../middleware/requireAuth';

const router = Router();

/**
 * @route  POST /api/ai/generate-recipe
 * @desc   Generate a recipe draft from a prompt using an LLM
 * @access Protected
 */
router.post('/generate-recipe', requireAuth, generateRecipe);

/**
 * @route  GET /api/ai/recommendations
 * @desc   Get personalized AI recipe recommendations
 * @access Protected
 */
router.get('/recommendations', requireAuth, getRecommendations);

export default router;
