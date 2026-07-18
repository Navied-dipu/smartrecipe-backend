import { Schema, model, Document, Model, Types } from 'mongoose';

// ─── TypeScript Interfaces ────────────────────────────────────────────────────

export type InteractionAction = 'view' | 'save' | 'cook';

export interface IInteraction extends Document {
  _id: Types.ObjectId;
  userId: string;                     // Better Auth user id — plain string, NOT ObjectId ref
  recipeId: Types.ObjectId;           // Mongoose ref to Recipe collection
  action: InteractionAction;
  createdAt: Date;
  updatedAt: Date;
}

export interface IInteractionModel extends Model<IInteraction> {
  /**
   * Count how many times a user has performed a given action on a recipe.
   * Useful to prevent duplicate 'save' entries before inserting.
   */
  countUserAction(
    userId: string,
    recipeId: Types.ObjectId,
    action: InteractionAction,
  ): Promise<number>;
}

// ─── Main Schema ──────────────────────────────────────────────────────────────

const InteractionSchema = new Schema<IInteraction, IInteractionModel>(
  {
    userId: {
      type: String,
      required: [true, 'userId (Better Auth user id) is required'],
      trim: true,
    },
    recipeId: {
      type: Schema.Types.ObjectId,
      ref: 'Recipe',
      required: [true, 'recipeId is required'],
    },
    action: {
      type: String,
      enum: {
        values: ['view', 'save', 'cook'] as InteractionAction[],
        message: 'Action must be view, save, or cook',
      },
      required: [true, 'action is required'],
    },
  },
  {
    timestamps: true,           // Adds createdAt + updatedAt
    collection: 'interactions',
  },
);

// ─── Indexes ──────────────────────────────────────────────────────────────────

// Primary: all interactions for a user (feed, history)
InteractionSchema.index({ userId: 1 });

// Primary: all interactions for a recipe (analytics, popularity)
InteractionSchema.index({ recipeId: 1 });

// Compound: user + action — "show all recipes a user has saved / cooked"
InteractionSchema.index({ userId: 1, action: 1 });

// Compound: user + recipe + action — deduplicate saves/cooks, check if already saved
InteractionSchema.index({ userId: 1, recipeId: 1, action: 1 });

// Sort interactions chronologically per user
InteractionSchema.index({ userId: 1, createdAt: -1 });

// ─── Static Methods ───────────────────────────────────────────────────────────

InteractionSchema.statics.countUserAction = function (
  userId: string,
  recipeId: Types.ObjectId,
  action: InteractionAction,
): Promise<number> {
  return this.countDocuments({ userId, recipeId, action }).exec();
};

// ─── Export ───────────────────────────────────────────────────────────────────

export const Interaction = model<IInteraction, IInteractionModel>(
  'Interaction',
  InteractionSchema,
);
