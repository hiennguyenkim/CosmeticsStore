const Product = require('../models/Product');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Cấu hình Multer để tải ảnh lên thư mục public/img/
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

// Kiểm tra loại file tải lên
const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Chỉ chấp nhận file hình ảnh!'), false);
    }
};

exports.upload = multer({ 
    storage: storage,
    fileFilter: fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 } // Giới hạn 5MB
});

// Lấy danh sách sản phẩm (có lọc theo danh mục, tìm kiếm và phân trang)
exports.getProducts = async (req, res) => {
    try {
        const { category, search } = req.query;
        let query = {};

        // Lọc theo danh mục
        if (category && category !== 'tat-ca') {
            query.category = category;
        }

        // Tìm kiếm theo tên
        if (search) {
            query.name = { $regex: search, $options: 'i' };
        }

        const products = await Product.find(query).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: products.length,
            products
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Lấy chi tiết sản phẩm theo ID
exports.getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }
        res.status(200).json({ success: true, product });
    } catch (error) {
        // Trường hợp ID không hợp lệ
        if (error.kind === 'ObjectId') {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm (ID không hợp lệ)' });
        }
        res.status(500).json({ success: false, message: error.message });
    }
};

// Thêm sản phẩm mới (chỉ Admin)
exports.createProduct = async (req, res) => {
    try {
        const { name, category, price, oldPrice, description, ingredients, benefits, stock } = req.body;
        
        let imageUrl = '/img/placeholder.jpg';
        if (req.file) {
            imageUrl = '/img/' + req.file.filename;
        }

        // Parse benefits array if it's sent as a string/JSON
        let parsedBenefits = [];
        if (benefits) {
            try {
                parsedBenefits = typeof benefits === 'string' ? JSON.parse(benefits) : benefits;
            } catch (e) {
                parsedBenefits = benefits.split(',').map(b => b.trim());
            }
        }

        const product = await Product.create({
            name,
            category,
            price: Number(price),
            oldPrice: oldPrice ? Number(oldPrice) : 0,
            image: imageUrl,
            description: description || '',
            ingredients: ingredients || '',
            benefits: parsedBenefits,
            stock: stock ? Number(stock) : 50
        });

        res.status(201).json({
            success: true,
            message: 'Thêm sản phẩm mới thành công',
            product
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Sửa sản phẩm (chỉ Admin)
exports.updateProduct = async (req, res) => {
    try {
        const { name, category, price, oldPrice, description, ingredients, benefits, stock } = req.body;
        
        let product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }

        // Xử lý ảnh mới nếu có tải lên
        let imageUrl = product.image;
        if (req.file) {
            // Xóa ảnh cũ nếu không phải placeholder
            if (product.image && !product.image.includes('placeholder.jpg') && product.image.startsWith('/img/')) {
                const oldPath = path.join(__dirname, '../public', product.image);
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }
            imageUrl = '/img/' + req.file.filename;
        }

        // Parse benefits
        let parsedBenefits = product.benefits;
        if (benefits) {
            try {
                parsedBenefits = typeof benefits === 'string' ? JSON.parse(benefits) : benefits;
            } catch (e) {
                parsedBenefits = benefits.split(',').map(b => b.trim());
            }
        }

        product.name = name || product.name;
        product.category = category || product.category;
        product.price = price !== undefined ? Number(price) : product.price;
        product.oldPrice = oldPrice !== undefined ? Number(oldPrice) : product.oldPrice;
        product.image = imageUrl;
        product.description = description !== undefined ? description : product.description;
        product.ingredients = ingredients !== undefined ? ingredients : product.ingredients;
        product.benefits = parsedBenefits;
        product.stock = stock !== undefined ? Number(stock) : product.stock;

        await product.save();

        res.status(200).json({
            success: true,
            message: 'Cập nhật sản phẩm thành công',
            product
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Xóa sản phẩm (chỉ Admin)
exports.deleteProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
        }

        // Xóa ảnh đính kèm khỏi ổ đĩa
        if (product.image && !product.image.includes('placeholder.jpg') && product.image.startsWith('/img/')) {
            const imagePath = path.join(__dirname, '../public', product.image);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        await Product.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: 'Xóa sản phẩm thành công'
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
