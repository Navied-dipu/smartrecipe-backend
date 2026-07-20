import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { Recipe } from '../models/Recipe';
import { sendSuccess } from '../utils/apiResponse';
import { AppError } from '../middleware/errorHandler';

// Helper to paginate
const paginate = (pageStr?: string, limitStr?: string) => {
  const page = parseInt(pageStr || '1', 10);
  const limit = parseInt(limitStr || '12', 10);
  return { page: page > 0 ? page : 1, limit: limit > 0 ? limit : 12 };
};

export const getRecipes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { q, cuisine, dietType, sort, page, limit } = req.query;
    const { page: p, limit: l } = paginate(page as string, limit as string);

    const query: any = {};
    
    if (q) {
      query.$text = { $search: q as string };
    }
    if (cuisine && cuisine !== 'All') {
      query.cuisine = cuisine;
    }
    if (dietType && dietType !== 'All') {
      query.dietType = dietType;
    }

    let sortOption: any = { createdAt: -1 };
    if (sort === 'highest-rated') sortOption = { rating: -1 };
    else if (sort === 'cook-time') sortOption = { cookTimeMinutes: 1 };
    else if (sort === 'newest') sortOption = { createdAt: -1 };

    const total = await Recipe.countDocuments(query);
    const recipes = await Recipe.find(query)
      .sort(sortOption)
      .skip((p - 1) * l)
      .limit(l);

    sendSuccess(res, {
      data: recipes,
      total,
      page: p,
      limit: l,
      totalPages: Math.ceil(total / l),
    });
  } catch (err) {
    next(err);
  }
};

export const getMyRecipes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.id;
    const recipes = await Recipe.find({ createdBy: userId }).sort({ createdAt: -1 });
    sendSuccess(res, recipes);
  } catch (err) {
    next(err);
  }
};

export const getRecipeById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      throw new AppError('Recipe not found', StatusCodes.NOT_FOUND);
    }
    sendSuccess(res, recipe);
  } catch (err) {
    next(err);
  }
};

export const getRelatedRecipes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      throw new AppError('Recipe not found', StatusCodes.NOT_FOUND);
    }

    const related = await Recipe.find({
      cuisine: recipe.cuisine,
      _id: { $ne: recipe._id }
    }).limit(4);

    sendSuccess(res, related);
  } catch (err) {
    next(err);
  }
};

export const createRecipe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.id;
    
    // Create new recipe from body, setting createdBy to current user
    const newRecipe = new Recipe({
      ...req.body,
      createdBy: userId,
    });

    await newRecipe.save();
    
    sendSuccess(res, newRecipe, 'Recipe created', StatusCodes.CREATED);
  } catch (err) {
    next(err);
  }
};

export const deleteRecipe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.id;
    const recipe = await Recipe.findById(req.params.id);
    
    if (!recipe) {
      throw new AppError('Recipe not found', StatusCodes.NOT_FOUND);
    }
    
    if (recipe.createdBy !== userId) {
      throw new AppError('Not authorized to delete this recipe', StatusCodes.FORBIDDEN);
    }

    await Recipe.deleteOne({ _id: recipe._id });
    sendSuccess(res, { message: 'Recipe deleted successfully' });
  } catch (err) {
    next(err);
  }
};
