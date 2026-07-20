import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { ZodError } from 'zod';
import { Types } from 'mongoose';
import { AppError } from '../middleware/errorHandler';
import { sendError, sendSuccess } from '../utils/apiResponse';
import {
  generateRecipeSchema,
  generatedRecipeSchema,
  GeneratedRecipe,
  recommendationResponseSchema,
} from '../validation/recipeValidation';
import { generateJSON } from '../utils/gemini';
import { Interaction } from '../models/Interaction';
import { UserProfile } from '../models/UserProfile';
import { Recipe } from '../models/Recipe';
import { logger } from '../utils/logger';

const RECENT_INTERACTION_LIMIT = 15;
const CANDIDATE_POOL_SIZE = 30;
const MIN_RECOMMENDATIONS = 6;
const MAX_RECOMMENDATIONS = 8;

/**
 * POST /api/ai/generate-recipe
 * Protected. Takes a free-text prompt and asks Gemini (Google) to draft a recipe
 * as JSON. The draft is validated and returned for the user to review/edit before
 * they submit it via POST /api/recipes. Nothing is persisted here.
 */
export async function generateRecipe(req: Request, res: Response): Promise<void> {
  try {
    // 1. Validate the inbound body
    const { prompt, length } = generateRecipeSchema.parse(req.body);

    // 2. Build the prompts
    const systemPrompt = buildSystemPrompt();
    const userPrompt = buildUserPrompt(prompt, length);

    // 3. Call Gemini (Google) — returns the parsed JSON object directly
    const parsed = await generateJSON(systemPrompt, userPrompt);

    // 4. Validate the JSON shape before sending to the frontend
    const draft: GeneratedRecipe = generatedRecipeSchema.parse(parsed);

    sendSuccess(res, draft, 'Recipe draft generated', StatusCodes.OK);
  } catch (err) {
    handleGenerateError(err, res);
  }
}

/**
 * GET /api/ai/recommendations
 * Protected. Returns personalized recipe recommendations for the current user,
 * powered by Gemini. Falls back to top-rated candidates if the AI call fails.
 *
 * Optional query filters: ?dietType=vegetarian&maxTime=30 narrow the candidate
 * pool before it is sent to the LLM.
 */
export async function getRecommendations(req: Request, res: Response): Promise<void> {
  const userId = req.user?.id;
  if (!userId) {
    sendError(res, 'Authentication required', StatusCodes.UNAUTHORIZED);
    return;
  }

  const dietTypeFilter = typeof req.query.dietType === 'string' ? req.query.dietType : undefined;
  const maxTimeFilter = Number(req.query.maxTime);
  const maxTime = Number.isFinite(maxTimeFilter) && maxTimeFilter > 0 ? maxTimeFilter : undefined;

  try {
    // 1. Current user's recent interactions (with recipe summary populated)
    const recentInteractions = (await Interaction.find({ userId })
      .sort({ createdAt: -1 })
      .limit(RECENT_INTERACTION_LIMIT)
      .populate('recipeId', 'title cuisine dietType')
      .lean()) as unknown as Array<{
      action: string;
      recipeId?: { _id?: unknown; title?: string; cuisine?: string; dietType?: string };
    }>;

    const interactedIds = recentInteractions
      .map((i) => (i.recipeId?._id ? String(i.recipeId._id) : undefined))
      .filter((id): id is string => Boolean(id));

    // 2. User profile preferences
    const profile = await UserProfile.findOne({ betterAuthUserId: userId }).lean();

    // 3. Candidate pool: recent + highly rated, excluding already-interacted
    const candidatePool = await buildCandidatePool({
      excludeIds: interactedIds,
      dietType: dietTypeFilter,
      maxTime,
    });

    if (candidatePool.length === 0) {
      sendSuccess(res, { recipes: [] }, 'No candidate recipes available');
      return;
    }

    // 4. Try the AI recommendation path; fall back on any failure.
    try {
      const recommended = await recommendWithAI({
        preferences: profile?.preferences,
        recentInteractions,
        candidatePool,
      });
      sendSuccess(res, { recipes: recommended, source: 'ai' }, 'Recommendations generated');
      return;
    } catch (aiErr) {
      logger.warn('[getRecommendations] AI path failed, using fallback:', aiErr);
    }

    // 5. Fallback: top-rated candidates with a generic reason.
    const fallback = candidatePool
      .sort((a, b) => b.rating - a.rating)
      .slice(0, MAX_RECOMMENDATIONS)
      .map((r) => ({ ...r, reason: 'Popular pick' }));

    sendSuccess(res, { recipes: fallback, source: 'fallback' }, 'Recommendations generated');
  } catch (err) {
    logger.error('getRecommendations error:', err);
    handleGenerateError(err, res);
  }
}

// ─── Candidate pool builder ────────────────────────────────────────────────────

async function buildCandidatePool(opts: {
  excludeIds: string[];
  dietType?: string;
  maxTime?: number;
}): Promise<Array<RecipeCandidate>> {
  const match: Record<string, unknown> = {};
  if (opts.excludeIds.length) {
    match._id = { $nin: opts.excludeIds.map((id) => new Types.ObjectId(id)) };
  }
  if (opts.dietType) match.dietType = opts.dietType;
  if (opts.maxTime) match.cookTimeMinutes = { $lte: opts.maxTime };

  // Recent recipes first, then high-rated — take a blended slice as the pool.
  const recent = await Recipe.find(match).sort({ createdAt: -1 }).limit(CANDIDATE_POOL_SIZE).lean();
  const alreadyTaken = new Set(recent.map((r) => r._id.toString()));
  const topRated = await Recipe.find({
    ...match,
    _id: { ...(match._id as object), $nin: [...(opts.excludeIds.map((id) => new Types.ObjectId(id))), ...[...alreadyTaken].map((id) => new Types.ObjectId(id))] },
  })
    .sort({ rating: -1 })
    .limit(CANDIDATE_POOL_SIZE)
    .lean();

  const merged = [...recent, ...topRated]
    .filter((r, idx, arr) => arr.findIndex((x) => x._id.toString() === r._id.toString()) === idx)
    .slice(0, CANDIDATE_POOL_SIZE);

  return merged.map((r) => ({
    _id: r._id.toString(),
    title: r.title,
    cuisine: r.cuisine,
    dietType: r.dietType,
    cookTimeMinutes: r.cookTimeMinutes,
    rating: r.rating,
  }));
}

// ─── AI recommendation path ────────────────────────────────────────────────────

async function recommendWithAI(opts: {
  preferences?: { cuisines: string[]; diet: string[] } | null;
  recentInteractions: Array<{ action: string; recipeId?: { title?: string; cuisine?: string; dietType?: string } }>;
  candidatePool: RecipeCandidate[];
}): Promise<Array<RecipeCandidate & { reason: string }>> {
  const systemPrompt = [
    'You are a recipe recommendation engine.',
    'Given a user\'s preferences and recent activity, pick the best matching recipes',
    'from the provided candidate list. Return ONLY JSON — no prose, no markdown fences.',
    'The JSON must match exactly: { "recommendations": [ { "recipeId": string, "reason": string } ] }',
    'Provide 6 to 8 recommendations, each with a short one-line reason.',
    'Only use recipeId values that appear in the candidate list. Do not invent ids.',
  ].join('\n');

  const pref = opts.preferences;
  const prefsSummary = pref
    ? `Preferred cuisines: ${pref.cuisines.join(', ') || 'any'}. Dietary needs: ${pref.diet.join(', ') || 'any'}.`
    : 'No stated preferences.';

  const recentSummary = opts.recentInteractions
    .slice(0, RECENT_INTERACTION_LIMIT)
    .map((i) => `- ${i.action} "${i.recipeId?.title ?? 'unknown'}" (${i.recipeId?.cuisine ?? '?'}, ${i.recipeId?.dietType ?? '?'})`)
    .join('\n');

  const candidateSummary = opts.candidatePool
    .map((c) => `- id:${c._id} | ${c.title} | cuisine:${c.cuisine} | diet:${c.dietType} | time:${c.cookTimeMinutes}min`)
    .join('\n');

  const userPrompt = [
    'USER PREFERENCES:',
    prefsSummary,
    '',
    'RECENT ACTIVITY (most recent first):',
    recentSummary || 'No recent activity.',
    '',
    'CANDIDATE RECIPES:',
    candidateSummary,
    '',
    `Return 6 to 8 of the best matches as JSON: { "recommendations": [ { "recipeId": string, "reason": string } ] }.`,
  ].join('\n');

  const parsed = await generateJSON(systemPrompt, userPrompt);
  const { recommendations } = recommendationResponseSchema.parse(parsed);

  // Validate recipeIds against the candidate pool; drop hallucinations.
  const byId = new Map(opts.candidatePool.map((c) => [c._id, c]));
  const valid = recommendations
    .filter((r) => byId.has(r.recipeId))
    .slice(0, MAX_RECOMMENDATIONS)
    .map((r) => ({ ...byId.get(r.recipeId)!, reason: r.reason }));

  if (valid.length < MIN_RECOMMENDATIONS) {
    // Not enough valid AI picks — treat as a weak result and let caller fall back.
    throw new AppError('Not enough valid AI recommendations', StatusCodes.UNPROCESSABLE_ENTITY);
  }

  return valid;
}

// ─── Types ─────────────────────────────────────────────────────────────────────
interface RecipeCandidate {
  _id: string;
  title: string;
  cuisine: string;
  dietType: string;
  cookTimeMinutes: number;
  rating: number;
}

// ─── Prompt builders ───────────────────────────────────────────────────────────

function buildSystemPrompt(): string {
  return [
    'You are a professional recipe writer and chef.',
    'Write clear, accurate, and appetizing recipes.',
    'Return ONLY valid JSON — no prose, no explanations, and absolutely no markdown code fences (do NOT wrap the output in ```json or ```).',
    'Output raw JSON and nothing else.',
    'The JSON must exactly match this TypeScript shape:',
    '{',
    '  "title": string,',
    '  "shortDescription": string,', // brief summary, ~1 sentence
    '  "fullDescription": string,', // richer description / background
    '  "ingredients": [{ "name": string, "quantity": string }],',
    '  "steps": string[],', // ordered cooking steps
    '  "cuisine": string,', // e.g. "Italian", "Indian"
    '  "dietType": string,', // e.g. "vegetarian", "vegan", "keto", "omnivore"
    '  "cookTimeMinutes": number,', // positive integer
    '  "difficulty": "easy" | "medium" | "hard"',
    '}',
    'Do not include any keys other than those listed.',
  ].join('\n');
}

function buildUserPrompt(prompt: string, length: 'short' | 'detailed'): string {
  const stepGuidance =
    length === 'short'
      ? 'Write 5 to 6 concise, clear steps.'
      : 'Write 8 to 12 detailed, thorough steps with technique cues.';

  return [
    `Create a recipe based on this request: "${prompt}".`,
    stepGuidance,
    'Respond with the JSON object only.',
  ].join('\n');
}

// ─── Error handling ────────────────────────────────────────────────────────────

function handleGenerateError(err: unknown, res: Response): void {
  if (err instanceof ZodError) {
    sendError(
      res,
      'Validation failed',
      StatusCodes.BAD_REQUEST,
      err.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join('; '),
    );
    return;
  }

  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode);
    return;
  }

  logger.error('generateRecipe error:', err);
  sendError(res, 'Failed to generate recipe', StatusCodes.INTERNAL_SERVER_ERROR);
}
