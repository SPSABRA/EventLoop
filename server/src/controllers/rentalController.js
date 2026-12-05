
import mongoose from 'mongoose';

import {
  Product,
  RentalRequest,
  ROLES
} from '../models/index.js';
import {
  REQUEST_STATUS,
  LIFECYCLE_STATUS,
  DEPOSIT_STATUS
} from '../utils/constants.js';

// GET /api/rentals/availability
export async function checkRentalAvailability(req, res, next) {
  try {
    const {
      productId,
      startDate,
      endDate,
      quantity
    } = req.query;

    const qty = Number(quantity || 1);
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        error: 'Invalid product ID'
      });
    }

    if (
      !datePattern.test(startDate || '') ||
      !datePattern.test(endDate || '') ||
      endDate < startDate
    ) {
      return res.status(400).json({
        error: 'Valid startDate and endDate are required'
      });
    }

    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({
        error: 'Quantity must be a positive integer'
      });
    }

    const result = await RentalRequest.checkAvailability({
      productId,
      startDate,
      endDate,
      quantity: qty
    });

    return res.status(200).json(result);

  } catch (error) {
    next(error);
  }
}

// POST /api/rentals
export async function createRentalRequest(req, res, next) {
  try {
    const {
      productId,
      startDate,
      endDate,
      quantity,
      eventType,
      notes
    } = req.body;

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        error: 'Invalid product ID'
      });
    }

    if (
      !datePattern.test(startDate || '') ||
      !datePattern.test(endDate || '') ||
      endDate < startDate
    ) {
      return res.status(400).json({
        error: 'Invalid rental dates'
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
    }).populate('supplier');

    if (
      !product ||
      !product.modes.includes('rental') ||
      !product.rental
    ) {
      return res.status(404).json({
        error: 'Rental product not found'
      });
    }

    const availability = await RentalRequest.checkAvailability({
      productId,
      startDate,
      endDate,
      quantity
    });

    if (!availability.available) {
      return res.status(409).json({
        error: 'Rental equipment is unavailable',
        availability
      });
    }

    const requestNumber =
      `RNT-${new Date().getFullYear()}-${Date.now()}`;

    const rental = await RentalRequest.create({
      requestNumber,
      product: product._id,
      customer: req.user._id,
      supplier: product.supplier._id,

      productName: product.name,
      customerName: req.user.name,
      customerPhone: req.user.phone || '',
      supplierName: product.supplier.businessName,

      eventType,
      notes,
      startDate,
      endDate,
      quantity,

      dailyRate: product.rental.dailyRate,
      depositAmount:
        product.rental.depositPerUnit * quantity
    });

    return res.status(201).json({
      message: 'Rental request created successfully',
      rental
    });

  } catch (error) {
    next(error);
  }
}

// GET /api/rentals
export async function getRentalRequests(req, res, next) {
  try {
    let filter = {};

    if (req.user.role === ROLES.CUSTOMER) {
      filter.customer = req.user._id;
    } else if (req.user.role === ROLES.SUPPLIER) {
      if (!req.supplierProfile) {
        return res.status(403).json({
          error: 'Supplier profile not found'
        });
      }

      filter.supplier = req.supplierProfile._id;
    }

    const rentals = await RentalRequest.find(filter)
      .sort({ createdAt: -1 });

    return res.status(200).json({ rentals });

  } catch (error) {
    next(error);
  }
}


function isSupplierOwner(req, rental) {
  return (
    req.user.role === 'supplier' &&
    req.supplierProfile &&
    String(rental.supplier) === String(req.supplierProfile._id)
  );
}

// PATCH /api/rentals/:id/cancel
export async function cancelRentalRequest(req, res, next) {
  try {
    const rental = await RentalRequest.findById(req.params.id);

    if (!rental) {
      return res.status(404).json({ error: 'Rental request not found' });
    }

    if (String(rental.customer) !== String(req.user._id)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (rental.requestStatus !== REQUEST_STATUS.PENDING) {
      return res.status(409).json({
        error: 'Only pending rental requests can be cancelled'
      });
    }

    rental.requestStatus = REQUEST_STATUS.CANCELLED;
    await rental.save();

    return res.status(200).json({
      message: 'Rental request cancelled successfully',
      rental
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/rentals/:id/approve
export async function approveRentalRequest(req, res, next) {
  try {
    const rental = await RentalRequest.findById(req.params.id);

    if (!rental) {
      return res.status(404).json({ error: 'Rental request not found' });
    }

    if (!isSupplierOwner(req, rental)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (rental.requestStatus !== REQUEST_STATUS.PENDING) {
      return res.status(409).json({
        error: 'Only pending requests can be approved'
      });
    }

    const availability = await RentalRequest.checkAvailability({
      productId: rental.product,
      startDate: rental.startDate,
      endDate: rental.endDate,
      quantity: rental.quantity,
      excludeRequestId: rental._id
    });

    if (!availability.available) {
      return res.status(409).json({
        error: 'Rental stock is unavailable for these dates',
        availability
      });
    }

    rental.requestStatus = REQUEST_STATUS.APPROVED;
    await rental.save();

    return res.status(200).json({
      message: 'Rental request approved successfully',
      rental
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/rentals/:id/reject
export async function rejectRentalRequest(req, res, next) {
  try {
    const rental = await RentalRequest.findById(req.params.id);

    if (!rental) {
      return res.status(404).json({ error: 'Rental request not found' });
    }

    if (!isSupplierOwner(req, rental)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (rental.requestStatus !== REQUEST_STATUS.PENDING) {
      return res.status(409).json({
        error: 'Only pending requests can be rejected'
      });
    }

    rental.requestStatus = REQUEST_STATUS.REJECTED;
    rental.supplierNote = req.body.supplierNote || '';
    await rental.save();

    return res.status(200).json({
      message: 'Rental request rejected successfully',
      rental
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/rentals/:id/lifecycle
export async function updateRentalLifecycle(req, res, next) {
  try {
    const rental = await RentalRequest.findById(req.params.id);

    if (!rental) {
      return res.status(404).json({ error: 'Rental request not found' });
    }

    if (!isSupplierOwner(req, rental)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (rental.requestStatus !== REQUEST_STATUS.APPROVED) {
      return res.status(409).json({
        error: 'Rental must be approved first'
      });
    }

    const transitions = {
      [LIFECYCLE_STATUS.AWAITING_COLLECTION]:
        LIFECYCLE_STATUS.COLLECTED,
      [LIFECYCLE_STATUS.COLLECTED]:
        LIFECYCLE_STATUS.RETURNED,
      [LIFECYCLE_STATUS.RETURNED]:
        LIFECYCLE_STATUS.COMPLETED
    };

    const nextStatus = req.body.lifecycleStatus;

    if (transitions[rental.lifecycleStatus] !== nextStatus) {
      return res.status(400).json({
        error: 'Invalid lifecycle transition'
      });
    }

    if (
      nextStatus === LIFECYCLE_STATUS.COMPLETED &&
      ![
        DEPOSIT_STATUS.REFUNDED,
        DEPOSIT_STATUS.PARTIALLY_REFUNDED,
        DEPOSIT_STATUS.FORFEITED
      ].includes(rental.depositStatus)
    ) {
      return res.status(409).json({
        error: 'Resolve the deposit before completing the rental'
      });
    }

    rental.lifecycleStatus = nextStatus;

    if (nextStatus === LIFECYCLE_STATUS.COLLECTED) {
      rental.depositStatus = DEPOSIT_STATUS.HELD;
    }

    await rental.save();

    return res.status(200).json({
      message: 'Rental lifecycle updated successfully',
      rental
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/rentals/:id/refund
export async function refundRentalDeposit(req, res, next) {
  try {
    const rental = await RentalRequest.findById(req.params.id);

    if (!rental) {
      return res.status(404).json({ error: 'Rental request not found' });
    }

    if (!isSupplierOwner(req, rental)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (
      rental.requestStatus !== REQUEST_STATUS.APPROVED ||
      rental.lifecycleStatus !== LIFECYCLE_STATUS.RETURNED
    ) {
      return res.status(409).json({
        error: 'Rental must be approved and returned before refund'
      });
    }

    if (rental.depositStatus !== DEPOSIT_STATUS.HELD) {
      return res.status(409).json({
        error: 'Deposit has already been resolved or is not held'
      });
    }

    const deduction = req.body.deductionAmount;

    if (
      typeof deduction !== 'number' ||
      !Number.isFinite(deduction) ||
      deduction < 0 ||
      deduction > rental.depositAmount
    ) {
      return res.status(400).json({
        error: 'Invalid deduction amount'
      });
    }

    rental.deductionAmount = deduction;
    rental.refundedAmount = rental.depositAmount - deduction;

    if (deduction === 0) {
      rental.depositStatus = DEPOSIT_STATUS.REFUNDED;
    } else if (rental.refundedAmount === 0) {
      rental.depositStatus = DEPOSIT_STATUS.FORFEITED;
    } else {
      rental.depositStatus = DEPOSIT_STATUS.PARTIALLY_REFUNDED;
    }

    await rental.save();

    return res.status(200).json({
      message: 'Rental deposit settlement recorded',
      rental
    });
  } catch (error) {
    next(error);
  }
}

