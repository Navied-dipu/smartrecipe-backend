// ─── Model exports ────────────────────────────────────────────────────────────
// Import models from here throughout the app — keeps imports consistent.

export { UserProfile } from './UserProfile';
export type { IUserProfile, IUserPreferences, IUserProfileModel } from './UserProfile';

export { Recipe } from './Recipe';
export type { IRecipe, IIngredient, DifficultyLevel, IRecipeModel } from './Recipe';

export { Interaction } from './Interaction';
export type { IInteraction, InteractionAction, IInteractionModel } from './Interaction';
