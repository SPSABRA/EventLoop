
import mongoose from 'mongoose';
import { Cart, Product } from '../models/index.js';

// Helper: get or create a customer's cart
async function getOrCreateCart(userId) {
  return Cart.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId, items: [] } },
    { new: true, upsert: true }
  );
}

// Helper: convert cart into response format
async function sendCartResponse(res, cart, status = 200) {
  await cart.populate({
    path: 'items.product',
    select: 'name image modes purchasePrice stock rental active'
  });

  return res.status(status).json({
    items: cart.items,
    cartId: cart._id
  });
}

// GET /api/cart/items
export async function getCartItems(req, res, next) {
  try {
    const cart = await getOrCreateCart(req.user._id);

    return sendCartResponse(res, cart);
  } catch (error) {
    next(error);
  }
}

// POST /api/cart/items
export async function addCartItem(req, res, next) {
  try {
    const {
      productId,
      mode,
      quantity,
      startDate,
      endDate
    } = req.body;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        error: 'Invalid product ID'
      });
    }

    if (!['purchase', 'rental'].includes(mode)) {
      return res.status(400).json({
        error: 'Mode must be purchase or rental'
      });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        error: 'Quantity must be a positive integer'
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

    if (!product.modes.includes(mode)) {
      return res.status(400).json({
        error: 'Product does not support this mode'
      });
    }

    if (mode === 'rental') {
      const datePattern = /^\d{4}-\d{2}-\d{2}$/;

      if (
        !datePattern.test(startDate || '') ||
        !datePattern.test(endDate || '') ||
        endDate < startDate
      ) {
        return res.status(400).json({
          error: 'Valid rental startDate and endDate are required'
        });
      }
    }

    const cart = await getOrCreateCart(req.user._id);

    const lineId = [
      productId,
      mode,
      mode === 'rental' ? startDate : 'na',
      mode === 'rental' ? endDate : 'na'
    ].join(':');

    const existingItem = cart.items.find(
      item => item.lineId === lineId
    );

    const newQuantity = existingItem
      ? existingItem.quantity + quantity
      : quantity;

    if (mode === 'purchase' && newQuantity > product.stock) {
      return res.status(400).json({
        error: 'Requested quantity exceeds available stock'
      });
    }

    if (
      mode === 'rental' &&
      newQuantity > product.rental.totalStock
    ) {
      return res.status(400).json({
        error: 'Requested quantity exceeds rental stock'
      });
    }

    if (existingItem) {
      existingItem.quantity = newQuantity;
    } else {
      cart.items.push({
        product: product._id,
        mode,
        quantity,
        ...(mode === 'rental' ? { startDate, endDate } : {})
      });
    }

    await cart.save();

    return sendCartResponse(res, cart, 201);
  } catch (error) {
    next(error);
  }
}

// PATCH /api/cart/items/:lineId
export async function updateCartItem(req, res, next) {
  try {
    const { lineId } = req.params;
    const { quantity } = req.body;

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        error: 'Quantity must be a positive integer'
      });
    }

    const cart = await getOrCreateCart(req.user._id);

    const item = cart.items.find(
      entry => entry.lineId === lineId
    );

    if (!item) {
      return res.status(404).json({
        error: 'Cart item not found'
      });
    }

    const product = await Product.findOne({
      _id: item.product,
      active: true
    });

    if (!product) {
      return res.status(404).json({
        error: 'Product not found'
      });
    }

    if (item.mode === 'purchase' && quantity > product.stock) {
      return res.status(400).json({
        error: 'Requested quantity exceeds available stock'
      });
    }

    if (
      item.mode === 'rental' &&
      (!product.rental ||
        quantity > product.rental.totalStock)
    ) {
      return res.status(400).json({
        error: 'Requested quantity exceeds rental stock'
      });
    }

    item.quantity = quantity;

    await cart.save();

    return sendCartResponse(res, cart);
  } catch (error) {
    next(error);
  }
}

// DELETE /api/cart/items/:lineId
export async function removeCartItem(req, res, next) {
  try {
    const { lineId } = req.params;

    const cart = await getOrCreateCart(req.user._id);

    const item = cart.items.find(
      entry => entry.lineId === lineId
    );

    if (!item) {
      return res.status(404).json({
        error: 'Cart item not found'
      });
    }

    cart.items.pull(item._id);

    await cart.save();

    return sendCartResponse(res, cart);
  } catch (error) {
    next(error);
  }
}
