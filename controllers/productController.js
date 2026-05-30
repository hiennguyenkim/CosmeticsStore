const Product = require('../models/Product');
const generateSlug = require('../utils/generateSlug');

// Get all products (with pagination, filters, sorting)
const getProducts = async (req, res, next) => {
  try {
    const { category, minPrice, maxPrice, search, sort, featured, page = 1, limit = 12 } = req.query;

    const query = {};

    // For public routes, default to showing only active products
    // Unless an admin/staff is requesting
    const isEmployee = req.user && (req.user.role === 'admin' || req.user.role === 'staff');
    if (!isEmployee) {
      query.isActive = true;
    }

    if (category) {
      query.category = category;
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } },
      ];
    }

    if (featured === 'true') {
      query.isFeatured = true;
    }

    // Sorting query
    let sortQuery = { createdAt: -1 };
    if (sort) {
      if (sort === 'price_asc') sortQuery = { price: 1 };
      else if (sort === 'price_desc') sortQuery = { price: -1 };
      else if (sort === 'newest') sortQuery = { createdAt: -1 };
      else if (sort === 'bestseller') sortQuery = { reviewCount: -1, stars: -1 };
    }

    // Pagination
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const skip = (pageNum - 1) * limitNum;

    const totalProducts = await Product.countDocuments(query);
    const products = await Product.find(query)
      .sort(sortQuery)
      .skip(skip)
      .limit(limitNum);

    const totalPages = Math.ceil(totalProducts / limitNum);

    res.json({
      products,
      totalPages,
      currentPage: pageNum,
      totalProducts,
    });
  } catch (error) {
    next(error);
  }
};

// Get product by ID
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    next(error);
  }
};

// Get product by slug
const getProductBySlug = async (req, res, next) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    next(error);
  }
};

// Create product [admin]
const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      category,
      brand,
      price,
      oldPrice,
      description,
      ingredients,
      benefits,
      usage,
      stock,
      isActive,
      isFeatured,
    } = req.body;

    if (!name || !price) {
      return res.status(400).json({ message: 'Name and price are required' });
    }

    // Handle files
    let images = [];
    if (req.files && req.files.length > 0) {
      images = req.files.map((file) => `/uploads/products/${file.filename}`);
    } else if (req.body.images) {
      images = Array.isArray(req.body.images) ? req.body.images : [req.body.images];
    }

    const slug = generateSlug(name);

    const product = await Product.create({
      name,
      slug,
      category,
      brand,
      price: Number(price),
      oldPrice: oldPrice ? Number(oldPrice) : undefined,
      images,
      description,
      ingredients,
      benefits,
      usage,
      stock: stock ? Number(stock) : 0,
      isActive: isActive === 'true' || isActive === true,
      isFeatured: isFeatured === 'true' || isFeatured === true,
    });

    res.status(201).json({
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    next(error);
  }
};

// Update product [admin]
const updateProduct = async (req, res, next) => {
  try {
    const {
      name,
      category,
      brand,
      price,
      oldPrice,
      description,
      ingredients,
      benefits,
      usage,
      stock,
      isActive,
      isFeatured,
      existingImages,
    } = req.body;

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    let updatedImages = [];
    if (existingImages) {
      updatedImages = Array.isArray(existingImages) ? existingImages : [existingImages];
    } else {
      updatedImages = product.images;
    }

    if (req.files && req.files.length > 0) {
      const newImages = req.files.map((file) => `/uploads/products/${file.filename}`);
      updatedImages = [...updatedImages, ...newImages];
    }

    if (name && name !== product.name) {
      product.name = name;
      product.slug = generateSlug(name);
    }

    if (category) product.category = category;
    if (brand) product.brand = brand;
    if (price !== undefined) product.price = Number(price);
    if (oldPrice !== undefined) product.oldPrice = oldPrice ? Number(oldPrice) : undefined;
    product.images = updatedImages;
    if (description !== undefined) product.description = description;
    if (ingredients !== undefined) product.ingredients = ingredients;
    if (benefits !== undefined) product.benefits = benefits;
    if (usage !== undefined) product.usage = usage;
    if (stock !== undefined) product.stock = Number(stock);
    if (isActive !== undefined) product.isActive = isActive === 'true' || isActive === true;
    if (isFeatured !== undefined) product.isFeatured = isFeatured === 'true' || isFeatured === true;

    await product.save();

    res.json({
      message: 'Product updated successfully',
      product,
    });
  } catch (error) {
    next(error);
  }
};

// Delete product [admin]
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// Toggle featured product status [admin]
const toggleFeatured = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    product.isFeatured = !product.isFeatured;
    await product.save();
    res.json({
      message: `Product featured status updated to ${product.isFeatured}`,
      product,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getProductById,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  toggleFeatured,
};
