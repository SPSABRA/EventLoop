
import mongoose from 'mongoose';
import { Product, Review } from '../models/index.js';

export async function getProductReviews(req, res, next) {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        error: 'Invalid product ID'
      });
    }

    const product = await Product.findOne({
      _id: productId,
      active: true
    });

    if (!product) {
      return res.status(404).json({
        error: 'Product not found'
      });
    }

    const reviews = await Review.find({
      product: productId
    })
      .populate('customer', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({ reviews });
  } catch (error) {
    next(error);
  }
}

export async function createProductReview(req, res, next) {
  try {
    const { productId } = req.params;
    const { rating, title, comment } = req.body;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        error: 'Invalid product ID'
      });
    }

    const product = await Product.findOne({
      _id: productId,
      active: true
    });

    if (!product) {
      return res.status(404).json({
        error: 'Product not found'
      });
    }

    if (
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      return res.status(400).json({
        error: 'Rating must be an integer from 1 to 5'
      });
    }

    if (
      typeof comment !== 'string' ||
      !comment.trim()
    ) {
      return res.status(400).json({
        error: 'Review comment is required'
      });
    }

    const existingReview = await Review.findOne({
      product: productId,
      customer: req.user._id
    });

    if (existingReview) {
      return res.status(409).json({
        error: 'You have already reviewed this product'
      });
    }

    const review = await Review.create({
      product: productId,
      customer: req.user._id,
      rating,
      title,
      comment
    });

    const updatedProduct = await Product.findById(productId);

    return res.status(201).json({
      review,
      ratingAverage: updatedProduct.ratingAverage,
      ratingCount: updatedProduct.ratingCount
    });
  } catch (error) {
    next(error);
  }
}
