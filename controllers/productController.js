const Product = require('../models/Product');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const generateSlug = require('../utils/generateSlug');

const categoryMap = {
    skincare: 'duong-da',
    sunscreen: 'khac',
    makeup: 'khac',
    haircare: 'cham-soc-toc',
    bodycare: 'duong-the',
    other: 'khac'
};

const normalizeCategory = (category) => categoryMap[category] || category;

const parseBoolean = (value, fallback = false) => {
    if (value === undefined || value === null || value === '') return fallback;
    if (typeof value === 'boolean') return value;
    return value === 'true' || value === '1' || value === 1;
};

const parseBenefits = (benefits, fallback = []) => {
    if (!benefits) return fallback;
    if (Array.isArray(benefits)) return benefits;

    try {
        const parsed = JSON.parse(benefits);
        return Array.isArray(parsed) ? parsed : fallback;
    } catch (e) {
        return String(benefits)
            .split(',')
            .map(benefit => benefit.trim())
            .filter(Boolean);
    }
};

const serializeProduct = (doc) => {
    const product = doc.toObject ? doc.toObject() : doc;
    const image = product.image || (product.images && product.images[0]) || '/img/placeholder.jpg';

    return {
        ...product,
        image,
        images: product.images && product.images.length > 0 ? product.images : [image],
        slug: product.slug || generateSlug(product.name),
        brand: product.brand || 'Lá Xanh',
        usage: product.usage || '',
        isActive: product.isActive !== false,
        isFeatured: Boolean(product.isFeatured)
    };
};

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dest = path.join(__dirname, '../public/img/');
        if (!fs.existsSync(dest)) {
            fs.mkdirSync(dest, { recursive: true });
        }
        cb(null, dest);
    },
    filename: function (req, file, cb) {
        cb(null, 'product-' + Date.now() + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Chỉ chấp nhận file hình ảnh!'), false);
    }
};

exports.upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 }
});

exports.getProducts = async (req, res) => {
    try {
        const {
            category,
            search,
            minPrice,
            maxPrice,
            sort = 'newest',
            page = 1,
            limit = 0
        } = req.query;

        const query = {};

        if (category && category !== 'tat-ca') {
            query.category = normalizeCategory(category);
        }

        if (search) {
            query.name = { $regex: search, $options: 'i' };
        }

        if (minPrice || maxPrice) {
            query.price = {};
            if (minPrice) query.price.$gte = Number(minPrice);
            if (maxPrice) query.price.$lte = Number(maxPrice);
        }

        const sortMap = {
            newest: { createdAt: -1 },
            price_asc: { price: 1 },
            price_desc: { price: -1 },
            bestseller: { reviewCount: -1, stars: -1 }
        };

        const pageNumber = Math.max(Number(page) || 1, 1);
        const limitNumber = Math.max(Number(limit) || 0, 0);
        const totalProducts = await Product.countDocuments(query);
        const totalPages = limitNumber > 0 ? Math.max(Math.ceil(totalProducts / limitNumber), 1) : 1;

        let dbQuery = Product.find(query).sort(sortMap[sort] || sortMap.newest);
        if (limitNumber > 0) {
            dbQuery = dbQuery.skip((pageNumber - 1) * limitNumber).limit(limitNumber);
        }

        const products = (await dbQuery).map(serializeProduct);

        return res.status(200).json({
            success: true,
            count: products.length,
            totalProducts,
            totalPages,
            currentPage: pageNumber,
            products
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }
        return res.status(200).json({ success: true, product: serializeProduct(product) });
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm (ID không hợp lệ)' });
        }
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.getProductBySlug = async (req, res) => {
    try {
        const { slug } = req.params;
        let product = await Product.findOne({ slug });

        if (!product) {
            const products = await Product.find();
            product = products.find(item => generateSlug(item.name) === slug);
        }

        if (!product) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }

        return res.status(200).json(serializeProduct(product));
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.createProduct = async (req, res) => {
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
            isFeatured
        } = req.body;

        const imageUrl = req.file ? `/img/${req.file.filename}` : '/img/placeholder.jpg';

        const product = await Product.create({
            name,
            slug: generateSlug(name),
            brand: brand || 'Lá Xanh',
            category: normalizeCategory(category),
            price: Number(price),
            oldPrice: oldPrice ? Number(oldPrice) : 0,
            image: imageUrl,
            images: [imageUrl],
            description: description || '',
            ingredients: ingredients || '',
            benefits: parseBenefits(benefits),
            usage: usage || '',
            stock: stock ? Number(stock) : 50,
            isActive: parseBoolean(isActive, true),
            isFeatured: parseBoolean(isFeatured, false)
        });

        return res.status(201).json({
            success: true,
            message: 'Thêm sản phẩm mới thành công',
            product: serializeProduct(product)
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateProduct = async (req, res) => {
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
            isFeatured
        } = req.body;

        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }

        let imageUrl = product.image;
        if (req.file) {
            if (product.image && !product.image.includes('placeholder.jpg') && product.image.startsWith('/img/')) {
                const oldPath = path.join(__dirname, '../public', product.image);
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }
            imageUrl = `/img/${req.file.filename}`;
        }

        product.name = name || product.name;
        product.slug = name ? generateSlug(name) : product.slug;
        product.brand = brand !== undefined ? brand : product.brand;
        product.category = category ? normalizeCategory(category) : product.category;
        product.price = price !== undefined ? Number(price) : product.price;
        product.oldPrice = oldPrice !== undefined ? Number(oldPrice) : product.oldPrice;
        product.image = imageUrl;
        product.images = imageUrl ? [imageUrl] : product.images;
        product.description = description !== undefined ? description : product.description;
        product.ingredients = ingredients !== undefined ? ingredients : product.ingredients;
        product.benefits = parseBenefits(benefits, product.benefits);
        product.usage = usage !== undefined ? usage : product.usage;
        product.stock = stock !== undefined ? Number(stock) : product.stock;
        product.isActive = parseBoolean(isActive, product.isActive);
        product.isFeatured = parseBoolean(isFeatured, product.isFeatured);

        await product.save();

        return res.status(200).json({
            success: true,
            message: 'Cập nhật sản phẩm thành công',
            product: serializeProduct(product)
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }

        if (product.image && !product.image.includes('placeholder.jpg') && product.image.startsWith('/img/')) {
            const imagePath = path.join(__dirname, '../public', product.image);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        await Product.findByIdAndDelete(req.params.id);

        return res.status(200).json({
            success: true,
            message: 'Xóa sản phẩm thành công'
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
