
import mongoose from 'mongoose';
import {
  Product,
  Category,
  PRODUCT_CONDITIONS
} from '../models/index.js';

const validSorts = [
  'newest',
  'price-asc',
  'price-desc',
  'name',
  'rating'
];

function sendError(res, message) {
  return res.status(400).json({ error: message });
}

export async function getProducts(req, res, next) {
  try {
    const {
      search,
      category,
      mode,
      condition,
      minPrice,
      maxPrice,
      sort = 'newest'
    } = req.query;

    const filter = { active: true };

    // Search product names and descriptions
    if (search) {
      filter.$text = { $search: String(search) };
    }

    // Category can be an ObjectId or a slug
    if (category) {
      const categoryDoc = mongoose.isValidObjectId(category)
        ? await Category.findById(category)
        : await Category.findOne({ slug: category });

      if (!categoryDoc) {
        return res.status(200).json({ products: [] });
      }

      filter.category = categoryDoc._id;
    }

    // Purchase or rental filter
    if (mode) {
      if (!['purchase', 'rental'].includes(mode)) {
        return sendError(res, 'Invalid product mode');
      }

      filter.modes = mode;
    }

    // Product condition
    if (condition) {
      if (!PRODUCT_CONDITIONS.includes(condition)) {
        return sendError(res, 'Invalid condition');
      }

      filter.condition = condition;
    }

    // Validate price range
    const min = minPrice === undefined
      ? null : Number(minPrice);

    const max = maxPrice === undefined
      ? null : Number(maxPrice);

    if (
      (min !== null && (!Number.isFinite(min) || min < 0)) ||
      (max !== null && (!Number.isFinite(max) || max < 0)) ||
      (min !== null && max !== null && min > max)
    ) {
      return sendError(res, 'Invalid price range');
    }

    if (!validSorts.includes(sort)) {
      return sendError(res, 'Invalid sort option');
    }

    // Retrieve products from MongoDB
    let products = await Product.find(filter)
      .populate('category', 'name slug')
      .populate(
        'supplier',
        'businessName location phone rating'
      );

    products = products.map(product => product.toJSON());

    // Get the price relevant to the selected mode
    function getPrice(product) {
      if (mode === 'purchase') {
        return product.purchasePrice;
      }

      if (mode === 'rental') {
        return product.rental?.dailyRate ?? null;
      }

      return product.price;
    }

    // Price filtering
    if (min !== null || max !== null) {
      products = products.filter(product => {
        const price = getPrice(product);

        if (price == null) return false;
        if (min !== null && price < min) return false;
        if (max !== null && price > max) return false;

        return true;
      });
    }

    // Sorting
    if (sort === 'newest') {
      products.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
    } else if (sort === 'name') {
      products.sort(
        (a, b) => a.name.localeCompare(b.name)
      );
    } else if (sort === 'rating') {
      products.sort(
        (a, b) => b.ratingAverage - a.ratingAverage
      );
    } else {
      products.sort((a, b) => {
        const priceA = getPrice(a);
        const priceB = getPrice(b);

        if (priceA == null && priceB == null) return 0;
        if (priceA == null) return 1;
        if (priceB == null) return -1;

        return sort === 'price-asc'
          ? priceA - priceB
          : priceB - priceA;
      });
    }

    return res.status(200).json({ products });
  } catch (error) {
    next(error);
  }
}

export async function getProductById(req, res, next) {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return sendError(res, 'Invalid product ID');
    }

    const product = await Product.findOne({
      _id: productId,
      active: true
    })
      .populate('category', 'name slug')
      .populate(
        'supplier',
        'businessName location phone rating'
      );

    if (!product) {
      return res.status(404).json({
        error: 'Product not found'
      });
    }

    return res.status(200).json({ product });
  } catch (error) {
    next(error);
  }
}


export async function createProduct(req, res, next) {
  try {
    const {
      name,
      category,
      shortDescription,
      condition,
      location,
      image,
      gallery,
      modes,
      purchasePrice,
      stock,
      rental
    } = req.body;

    if (!name || !category || !modes) {
      return res.status(400).json({
        error: 'Name, category and modes are required'
      });
    }

    if (!mongoose.isValidObjectId(category)) {
      return res.status(400).json({
        error: 'Invalid category ID'
      });
    }

    const existingCategory = await Category.findById(category);

    if (!existingCategory) {
      return res.status(404).json({
        error: 'Category not found'
      });
    }

    const product = await Product.create({
      name,
      category,
      supplier: req.supplierProfile._id,
      shortDescription,
      condition,
      location,
      image,
      gallery,
      modes,
      purchasePrice,
      stock,
      rental
    });

    return res.status(201).json({
      message: 'Product created successfully',
      product
    });

  } catch (error) {
    next(error);
  }
}


export async function updateProduct(req, res, next) {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        error: 'Invalid product ID'
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        error: 'Product not found'
      });
    }

    if (
      product.supplier.toString() !==
      req.supplierProfile._id.toString()
    ) {
      return res.status(403).json({
        error: 'You cannot update another supplier product'
      });
    }

    const allowedFields = [
      'name',
      'category',
      'shortDescription',
      'condition',
      'location',
      'image',
      'gallery',
      'modes',
      'purchasePrice',
      'stock',
      'rental',
      'unitLabel',
      'allowedEventTypes',
      'defaultAcquisition',
      'bundleMeta',
      'active'
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        product.set(field, req.body[field]);
      }
    }

    await product.save();

    return res.status(200).json({
      message: 'Product updated successfully',
      product
    });

  } catch (error) {
    next(error);
  }
}


export async function deleteProduct(req, res, next) {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({
        error: 'Invalid product ID'
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        error: 'Product not found'
      });
    }

    if (
      product.supplier.toString() !==
      req.supplierProfile._id.toString()
    ) {
      return res.status(403).json({
        error: 'You cannot delete another supplier product'
      });
    }

    product.active = false;

    await product.save();

    return res.status(200).json({
      message: 'Product deactivated successfully'
    });

  } catch (error) {
    next(error);
  }
}


export async function getMySupplierProducts(req, res, next) {
  try {
    const supplierId = req.supplierProfile._id;

    const products = await Product.find({
      supplier: supplierId
    })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      products
    });

  } catch (error) {
    next(error);
  }
}
