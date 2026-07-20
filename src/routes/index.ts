import { Router } from 'express';
import healthRoutes from './healthRoutes';
import aiRoutes from './aiRoutes';
import recipeRoutes from './recipeRoutes';
import interactionRoutes from './interactionRoutes';

const router = Router();

// ─── Mount sub-routers ────────────────────────────────────────────────────────
router.use('/health', healthRoutes);
router.use('/ai', aiRoutes);
router.use('/recipes', recipeRoutes);
router.use('/interactions', interactionRoutes);

// Add future resource routes here, e.g.:
// router.use('/users',   userRoutes);

export default router;
