import { Router } from 'express';
import {
  getRecipes,
  getMyRecipes,
  getRecipeById,
  getRelatedRecipes,
  createRecipe,
  deleteRecipe
} from '../controllers/recipeController';
import { requireAuth } from '../middleware/requireAuth';

const router = Router();

// Order is important!
router.get('/', getRecipes);
router.post('/', requireAuth, createRecipe);
router.get('/mine', requireAuth, getMyRecipes);
router.get('/:id', getRecipeById);
router.delete('/:id', requireAuth, deleteRecipe);
router.get('/:id/related', getRelatedRecipes);

export default router;
