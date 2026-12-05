
import mongoose from 'mongoose';

import {
  User,
  Product,
  Order,
  RentalRequest,
  SupplierProfile
} from '../models/index.js';

// GET /api/admin/dashboard
export async function getAdminDashboard(req, res, next) {
  try {
    const [
      totalUsers,
      totalSuppliers,
      totalProducts,
      activeProducts,
      totalOrders,
      totalRentals
    ] = await Promise.all([
      User.countDocuments(),
      SupplierProfile.countDocuments(),
      Product.countDocuments(),
      Product.countDocuments({ active: true }),
      Order.countDocuments(),
      RentalRequest.countDocuments()
    ]);

    return res.status(200).json({
      totalUsers,
      totalSuppliers,
      totalProducts,
      activeProducts,
      totalOrders,
      totalRentals
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/products
export async function getAdminProducts(req, res, next) {
  try {
    const products = await Product.find()
      .populate('category', 'name slug')
      .populate('supplier', 'businessName status')
      .sort({ createdAt: -1 });

    return res.status(200).json({ products });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/admin/products/:id/status
export async function updateAdminProductStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { active } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        error: 'Invalid product ID'
      });
    }

    if (typeof active !== 'boolean') {
      return res.status(400).json({
        error: 'active must be true or false'
      });
    }

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        error: 'Product not found'
      });
    }

    product.active = active;
    await product.save();

    return res.status(200).json({
      message: 'Product status updated successfully',
      product
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/orders
export async function getAdminOrders(req, res, next) {
  try {
    const orders = await Order.find()
      .populate('customer', 'name email')
      .sort({ placedAt: -1 });

    return res.status(200).json({ orders });
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/rentals
export async function getAdminRentals(req, res, next) {
  try {
    const rentals = await RentalRequest.find()
      .populate('product', 'name')
      .populate('customer', 'name email')
      .populate('supplier', 'businessName')
      .sort({ createdAt: -1 });

    return res.status(200).json({ rentals });
  } catch (error) {
    next(error);
  }
}
