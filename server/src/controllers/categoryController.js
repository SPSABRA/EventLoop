
import { Category } from '../models/index.js';

export async function getCategories(req, res, next) {
  try {
    const categories = await Category.find()
      .sort({ sortOrder: 1, name: 1 });

    res.status(200).json({ categories });
  } catch (error) {
    next(error);
  }
}
