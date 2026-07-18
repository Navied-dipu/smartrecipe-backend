import { Schema, model, Document, Model, Types } from 'mongoose';

// ─── TypeScript Interfaces ────────────────────────────────────────────────────

export interface IIngredient {
  name: string;
  quantity: string;
}

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface IRecipe extends Document {
  _id: Types.ObjectId;
  title: string;
  shortDescription: string;
  fullDescription: string;
  ingredients: IIngredient[];
  steps: string[];
  cuisine: string;
  dietType: string;
  cookTimeMinutes: number;
  difficulty: DifficultyLevel;
  imageUrl?: string;
  rating: number;
  ratingsCount: number;
  createdBy: string;            // Better Auth user id — plain string, NOT ObjectId ref
  createdAt: Date;
  updatedAt: Date;
}

export interface IRecipeModel extends Model<IRecipe> {}

// ─── Sub-Schemas ──────────────────────────────────────────────────────────────

const IngredientSchema = new Schema<IIngredient>(
  {
    name: {
      type: String,
      required: [true, 'Ingredient name is required'],
      trim: true,
    },
    quantity: {
      type: String,
      required: [true, 'Ingredient quantity is required'],
      trim: true,
    },
  },
  { _id: false }, // Array item — no separate _id needed
);

// ─── Main Schema ──────────────────────────────────────────────────────────────

const RecipeSchema = new Schema<IRecipe, IRecipeModel>(
  {
    title: {
      type: String,
      required: [true, 'Recipe title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    shortDescription: {
      type: String,
      required: [true, 'Short description is required'],
      trim: true,
      maxlength: [500, 'Short description cannot exceed 500 characters'],
    },
    fullDescription: {
      type: String,
      required: [true, 'Full description is required'],
      trim: true,
    },
    ingredients: {
      type: [IngredientSchema],
      required: [true, 'At least one ingredient is required'],
      validate: {
        validator: (arr: IIngredient[]): boolean => arr.length > 0,
        message: 'Recipe must have at least one ingredient',
      },
    },
    steps: {
      type: [String],
      required: [true, 'At least one step is required'],
      validate: {
        validator: (arr: string[]): boolean => arr.length > 0,
        message: 'Recipe must have at least one step',
      },
    },
    cuisine: {
      type: String,
      required: [true, 'Cuisine is required'],
      trim: true,
    },
    dietType: {
      type: String,
      required: [true, 'Diet type is required'],
      trim: true,
    },
    cookTimeMinutes: {
      type: Number,
      required: [true, 'Cook time is required'],
      min: [1, 'Cook time must be at least 1 minute'],
    },
    difficulty: {
      type: String,
      enum: {
        values: ['easy', 'medium', 'hard'] as DifficultyLevel[],
        message: 'Difficulty must be easy, medium, or hard',
      },
      required: [true, 'Difficulty is required'],
    },
    imageUrl: {
      type: String,
      trim: true,
    },
    rating: {
      type: Number,
      default: 0,
      min: [0, 'Rating cannot be negative'],
      max: [5, 'Rating cannot exceed 5'],
    },
    ratingsCount: {
      type: Number,
      default: 0,
      min: [0, 'Ratings count cannot be negative'],
    },
    createdBy: {
      type: String,
      required: [true, 'createdBy (Better Auth user id) is required'],
      trim: true,
    },
  },
  {
    timestamps: true,         // Adds createdAt + updatedAt
    collection: 'recipes',
  },
);

// ─── Indexes ──────────────────────────────────────────────────────────────────

// Full-text search across title, shortDescription, fullDescription
RecipeSchema.index(
  { title: 'text', shortDescription: 'text', fullDescription: 'text' },
  {
    weights: { title: 10, shortDescription: 5, fullDescription: 1 },
    name: 'recipe_text_search',
  },
);

// Fast lookups by the creator's Better Auth user id
RecipeSchema.index({ createdBy: 1 });

// Filter + sort by cuisine, dietType, difficulty
RecipeSchema.index({ cuisine: 1 });
RecipeSchema.index({ dietType: 1 });
RecipeSchema.index({ difficulty: 1 });

// Sort by top-rated
RecipeSchema.index({ rating: -1 });

// Sort by newest
RecipeSchema.index({ createdAt: -1 });

// Compound: filter by cuisine and sort by rating (common browse pattern)
RecipeSchema.index({ cuisine: 1, rating: -1 });

// ─── Export ───────────────────────────────────────────────────────────────────

export const Recipe = model<IRecipe, IRecipeModel>('Recipe', RecipeSchema);
