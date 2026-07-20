import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ZodError } from 'zod';
import { Types } from 'mongoose';
import { Interaction } from '../models/Interaction';
import { interactionSchema } from '../validation/recipeValidation';
import { sendError, sendSuccess } from '../utils/apiResponse';
import { AppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

/**
 * POST /api/interactions
 * Protected. Logs a view/save/cook interaction for the current user.
 * Saves/cooks are deduplicated (one per user+recipe+action); views may repeat.
 */
export async function logInteraction(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { recipeId, action } = interactionSchema.parse(req.body);
    const userId = req.user?.id;

    if (!userId) {
      throw new AppError('Authentication required', StatusCodes.UNAUTHORIZED);
    }

    if (!Types.ObjectId.isValid(recipeId)) {
      throw new AppError('Invalid recipeId', StatusCodes.BAD_REQUEST);
    }

    // Dedupe save/cook so the recommendation signal isn't inflated.
    if (action === 'save' || action === 'cook') {
      const existing = await Interaction.findOne({ userId, recipeId, action }).exec();
      if (existing) {
        sendSuccess(res, { message: 'Already logged' }, 'Already logged', StatusCodes.OK);
        return;
      }
    }

    const interaction = new Interaction({ userId, recipeId, action });
    await interaction.save();

    sendSuccess(res, interaction, 'Interaction logged', StatusCodes.CREATED);
  } catch (err) {
    if (err instanceof ZodError) {
      sendError(
        res,
        'Validation failed',
        StatusCodes.BAD_REQUEST,
        err.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join('; '),
      );
      return;
    }
    logger.error('logInteraction error:', err);
    next(err);
  }
}
