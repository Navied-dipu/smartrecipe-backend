import { z } from 'zod';

// ─── Inbound request body for AI recipe generation ─────────────────────────────
export const generateRecipeSchema = z.object({
  prompt: z
    .string({ error: 'prompt is required' })
    .trim()
    .min(3, { error: 'prompt must be at least 3 characters' })
    .max(2000, { error: 'prompt cannot exceed 2000 characters' }),
  length: z.enum(['short', 'detailed'], {
    error: "length must be 'short' or 'detailed'",
  }),
});

export type GenerateRecipeInput = z.infer<typeof generateRecipeSchema>;

// ─── Shape the LLM is asked to return (validated after generation) ─────────────
export const generatedRecipeSchema = z.object({
  title: z.string().trim().min(1),
  shortDescription: z.string().trim().min(1),
  fullDescription: z.string().trim().min(1),
  ingredients: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        quantity: z.string().trim().min(1),
      }),
    )
    .min(1, { error: 'at least one ingredient is required' }),
  steps: z.array(z.string().trim().min(1)).min(1, { error: 'at least one step is required' }),
  cuisine: z.string().trim().min(1),
  dietType: z.string().trim().min(1),
  cookTimeMinutes: z.number().int().positive(),
  difficulty: z.enum(['easy', 'medium', 'hard']),
});

export type GeneratedRecipe = z.infer<typeof generatedRecipeSchema>;

// ─── Inbound interaction body ──────────────────────────────────────────────────
export const interactionSchema = z.object({
  recipeId: z.string({ error: 'recipeId is required' }).trim().min(1, { error: 'recipeId is required' }),
  action: z.enum(['view', 'save', 'cook'], {
    error: "action must be 'view', 'save', or 'cook'",
  }),
});

export type InteractionInput = z.infer<typeof interactionSchema>;

// ─── AI recommendation response shape (validated after generation) ─────────────
export const recommendationResponseSchema = z.object({
  recommendations: z
    .array(
      z.object({
        recipeId: z.string().trim().min(1),
        reason: z.string().trim().min(1),
      }),
    )
    .min(1),
});

export type RecommendationResponse = z.infer<typeof recommendationResponseSchema>;
