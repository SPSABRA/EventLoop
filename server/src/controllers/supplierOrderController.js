
import mongoose from 'mongoose';

import {
  Order,
  ORDER_STATUS
} from '../models/index.js';

function getSupplierItems(order, supplierId) {
  return order.items.filter(
    item => String(item.supplier) === String(supplierId)
  );
}

// GET /api/suppliers/me/orders
export async function getSupplierOrders(req, res, next) {
  try {
    const supplierId = req.supplierProfile._id;

    const orders = await Order.find({
      'items.supplier': supplierId
    }).sort({ placedAt: -1 });

    const results = orders.map(order => ({
      orderId: order._id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      placedAt: order.placedAt,
      orderStatus: order.orderStatus,
      items: getSupplierItems(order, supplierId)
    }));

    return res.status(200).json({
      orders: results
    });

  } catch (error) {
    next(error);
  }
}

// GET /api/suppliers/me/orders/:id
export async function getSupplierOrderById(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        error: 'Invalid order ID'
      });
    }

    const supplierId = req.supplierProfile._id;

    const order = await Order.findOne({
      _id: req.params.id,
      'items.supplier': supplierId
    });

    if (!order) {
      return res.status(404).json({
        error: 'Order not found'
      });
    }

    return res.status(200).json({
      order: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        placedAt: order.placedAt,
        orderStatus: order.orderStatus,
        fulfillmentType: order.fulfillmentType,
        items: getSupplierItems(order, supplierId)
      }
    });

  } catch (error) {
    next(error);
  }
}

// PATCH /api/suppliers/me/orders/:id/status
export async function updateSupplierOrderStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { orderStatus } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        error: 'Invalid order ID'
      });
    }

    const allowedTransitions = {
      [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PROCESSING],
      [ORDER_STATUS.PROCESSING]: [ORDER_STATUS.SHIPPED],
      [ORDER_STATUS.SHIPPED]: [ORDER_STATUS.DELIVERED]
    };

    const supplierId = String(req.supplierProfile._id);

    const order = await Order.findOne({
      _id: id,
      'items.supplier': supplierId
    });

    if (!order) {
      return res.status(404).json({
        error: 'Order not found'
      });
    }

    // An order has only one overall status.
    // Never let one supplier update a mixed-supplier order.
    const ownsEveryItem = order.items.every(
      item => String(item.supplier) === supplierId
    );

    if (!ownsEveryItem) {
      return res.status(409).json({
        error: 'Mixed-supplier orders require separate fulfillment tracking'
      });
    }

    if (!allowedTransitions[order.orderStatus]?.includes(orderStatus)) {
      return res.status(409).json({
        error: 'Invalid order status transition'
      });
    }

    order.orderStatus = orderStatus;

    order.timeline.push({
      status: orderStatus,
      note: 'Updated by supplier'
    });

    await order.save();

    return res.status(200).json({
      message: 'Order status updated successfully',
      order
    });

  } catch (error) {
    next(error);
  }
}
