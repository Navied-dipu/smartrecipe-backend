import { Router } from 'express';
import healthRoutes from './healthRoutes';

const router = Router();

// ─── Mount sub-routers ────────────────────────────────────────────────────────
router.use('/health', healthRoutes);

// Add future resource routes here, e.g.:
// router.use('/recipes', recipeRoutes);
// router.use('/users',   userRoutes);

export default router;
