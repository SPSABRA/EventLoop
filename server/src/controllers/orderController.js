
import mongoose from 'mongoose';
import { randomInt } from 'node:crypto';

import {
  Cart,
  Product,
  Order,
  RentalRequest,
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  FULFILLMENT_TYPES,
  REQUEST_STATUS
} from '../models/index.js';

function apiError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validDate(date) {
  if (typeof date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date;
}

function makeNumber(prefix) {
  const year = new Date().getFullYear();
  const number = randomInt(1000000000, 10000000000);
  return `${prefix}-${year}-${number}`;
}

// POST /api/orders/checkout
export async function checkout(req, res, next) {
  const session = await mongoose.startSession();

  try {
    const {
      customerName,
      customerEmail,
      customerPhone,
      fulfillmentType,
      deliveryAddress,
      pickupNote,
      paymentMethod,
      eventType,
      notes
    } = req.body;

    if (
      !customerName?.trim() ||
      !customerEmail?.trim() ||
      !customerPhone?.trim()
    ) {
      throw apiError(400, 'Customer contact details are required');
    }

    if (!Object.values(FULFILLMENT_TYPES).includes(fulfillmentType)) {
      throw apiError(400, 'Invalid fulfillment type');
    }

    if (!Object.values(PAYMENT_METHODS).includes(paymentMethod)) {
      throw apiError(400, 'Invalid payment method');
    }

    if (
      fulfillmentType === FULFILLMENT_TYPES.DELIVERY &&
      !deliveryAddress?.addressLine?.trim()
    ) {
      throw apiError(400, 'Delivery address is required');
    }

    let createdOrder;

    await session.withTransaction(async () => {
      const cart = await Cart.findOne({
        user: req.user._id
      }).session(session);

      if (!cart || cart.items.length === 0) {
        throw apiError(400, 'Shopping cart is empty');
      }

      const orderItems = [];
      const rentalLines = [];

      for (const item of cart.items) {
        const product = await Product.findOne({
          _id: item.product,
          active: true
        }).session(session);

        if (!product) {
          throw apiError(404, 'A cart product is unavailable');
        }

        if (
          !Number.isInteger(item.quantity) ||
          item.quantity < 1 ||
          !product.modes.includes(item.mode)
        ) {
          throw apiError(400, 'Invalid cart item');
        }

        const base = {
          product: product._id,
          supplier: product.supplier,
          productName: product.name,
          supplierName: '',
          mode: item.mode,
          quantity: item.quantity
        };

        if (item.mode === 'purchase') {
          if (
            !Number.isFinite(product.purchasePrice) ||
            product.purchasePrice <= 0
          ) {
            throw apiError(400, 'Invalid purchase price');
          }

          // Conditional update prevents overselling purchase stock.
          const updated = await Product.updateOne(
            {
              _id: product._id,
              active: true,
              stock: { $gte: item.quantity }
            },
            { $inc: { stock: -item.quantity } },
            { session }
          );

          if (updated.modifiedCount !== 1) {
            throw apiError(409, `Insufficient stock: ${product.name}`);
          }

          orderItems.push({
            ...base,
            unitPrice: product.purchasePrice,
            lineTotal: product.purchasePrice * item.quantity
          });

        } else if (item.mode === 'rental') {
          if (
            !validDate(item.startDate) ||
            !validDate(item.endDate) ||
            item.endDate < item.startDate
          ) {
            throw apiError(400, 'Invalid rental dates');
          }

          if (
            !product.rental ||
            !Number.isFinite(product.rental.dailyRate) ||
            product.rental.dailyRate <= 0
          ) {
            throw apiError(400, 'Invalid rental product');
          }

          // Availability is checked again at checkout.
          const availability = await RentalRequest.checkAvailability({
            productId: product._id,
            startDate: item.startDate,
            endDate: item.endDate,
            quantity: item.quantity
          });

          if (!availability.available) {
            throw apiError(409, `Rental unavailable: ${product.name}`);
          }

          const days = Math.round(
            (Date.parse(`${item.endDate}T00:00:00Z`) -
              Date.parse(`${item.startDate}T00:00:00Z`)) /
              86400000
          ) + 1;

          const rentalSubtotal =
            days * product.rental.dailyRate * item.quantity;

          const depositPerUnit =
            product.rental.depositPerUnit || 0;

          orderItems.push({
            ...base,
            dailyRate: product.rental.dailyRate,
            depositPerUnit,
            startDate: item.startDate,
            endDate: item.endDate,
            days,
            rentalSubtotal,
            depositAmount: depositPerUnit * item.quantity,
            lineTotal: rentalSubtotal
          });

          rentalLines.push({
            product,
            item
          });

        } else {
          throw apiError(400, 'Invalid product mode');
        }
      }

      let paymentStatus;

      if (paymentMethod === PAYMENT_METHODS.CARD ||
          paymentMethod === PAYMENT_METHODS.BANK_TRANSFER) {
        paymentStatus = PAYMENT_STATUS.PAID;
      } else if (
        fulfillmentType === FULFILLMENT_TYPES.DELIVERY
      ) {
        paymentStatus = PAYMENT_STATUS.PAY_ON_DELIVERY;
      } else {
        paymentStatus = PAYMENT_STATUS.PAY_ON_PICKUP;
      }

      const [order] = await Order.create([{
        orderNumber: makeNumber('ORD'),
        customer: req.user._id,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        fulfillmentType,
        deliveryAddress:
          fulfillmentType === FULFILLMENT_TYPES.DELIVERY
            ? deliveryAddress
            : undefined,
        pickupNote,
        paymentMethod,
        paymentStatus,
        eventType,
        notes,
        items: orderItems,
        timeline: [{
          status: ORDER_STATUS.CONFIRMED,
          note: 'Order placed successfully'
        }]
      }], { session });

      // Create rental requests linked to this order.
      for (const rentalLine of rentalLines) {
        const { product, item } = rentalLine;

        const [rental] = await RentalRequest.create([{
          requestNumber: makeNumber('RNT'),
          product: product._id,
          customer: req.user._id,
          supplier: product.supplier,
          order: order._id,
          productName: product.name,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          startDate: item.startDate,
          endDate: item.endDate,
          quantity: item.quantity,
          dailyRate: product.rental.dailyRate,
          depositAmount:
            (product.rental.depositPerUnit || 0) * item.quantity,
          eventType,
          notes,
          requestStatus: REQUEST_STATUS.PENDING
        }], { session });

        const orderItem = order.items.find(
          line =>
            String(line.product) === String(product._id) &&
            line.mode === 'rental' &&
            line.startDate === item.startDate &&
            line.endDate === item.endDate &&
            !line.rentalRequest
        );

        if (!orderItem) {
          throw apiError(500, 'Rental order linking failed');
        }

        orderItem.rentalRequest = rental._id;
      }

      if (rentalLines.length > 0) {
        await order.save({ session });
      }

      // Clear the cart only after successful order creation.
      cart.items = [];
      await cart.save({ session });

      createdOrder = order;
    });

    return res.status(201).json({
      message: 'Order placed successfully (simulated payment)',
      order: createdOrder
    });

  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
}

// GET /api/orders
export async function getMyOrders(req, res, next) {
  try {
    const orders = await Order.find({
      customer: req.user._id
    }).sort({ placedAt: -1 });

    return res.status(200).json({ orders });
  } catch (error) {
    next(error);
  }
}

// GET /api/orders/:id
export async function getOrderById(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid order ID' });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      customer: req.user._id
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    return res.status(200).json({ order });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/orders/:id/cancel
export async function cancelOrder(req, res, next) {
  const session = await mongoose.startSession();

  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw apiError(400, 'Invalid order ID');
    }

    const reason = req.body?.cancelReason;

    if (typeof reason !== 'string' || !reason.trim()) {
      throw apiError(400, 'Cancellation reason is required');
    }

    let cancelledOrder;

    await session.withTransaction(async () => {
      const order = await Order.findOne({
        _id: req.params.id,
        customer: req.user._id
      }).session(session);

      if (!order) {
        throw apiError(404, 'Order not found');
      }

      if (order.orderStatus !== ORDER_STATUS.CONFIRMED) {
        throw apiError(409, 'Only confirmed orders can be cancelled');
      }

      // Do not cancel orders with rentals already approved
      // or equipment already collected.
      for (const item of order.items) {
        if (item.mode !== 'rental') continue;

        const rental = await RentalRequest.findOne({
          _id: item.rentalRequest,
          order: order._id,
          customer: req.user._id
        }).session(session);

        if (!rental || rental.requestStatus !== REQUEST_STATUS.PENDING) {
          throw apiError(
            409,
            'Cannot cancel an order with a non-pending rental'
          );
        }

        rental.requestStatus = REQUEST_STATUS.CANCELLED;
        await rental.save({ session });
      }

      // Restore stock for purchase items.
      for (const item of order.items) {
        if (item.mode === 'purchase') {
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } },
            { session }
          );
        }
      }

      order.orderStatus = ORDER_STATUS.CANCELLED;
      order.cancelReason = reason.trim();
      order.timeline.push({
        status: ORDER_STATUS.CANCELLED,
        note: reason.trim()
      });

      await order.save({ session });
      cancelledOrder = order;
    });

    return res.status(200).json({
      message: 'Order cancelled successfully',
      order: cancelledOrder
    });

  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
}
