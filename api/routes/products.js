const express = require('express');
const router = express.Router();
const { body, param, query, validationResult } = require('express-validator');

// Mock database (replace with real database connection)
const productsDB = [
    {
        id: 1,
        name: "Baam 100% My Whey",
        shortDescription: "Premium whey protein for muscle growth",
        price: 1250,
        originalPrice: 1699,
        points: 200,
        rating: 4.8,
        reviewCount: 200,
        images: [
            "/assets/img/product-mock3.png",
            "/assets/img/place-holder0.png"
        ],
        expiry: "20/2026",
        variants: {
            sizes: [
                { id: "sample", name: "Sample", available: true, featured: true },
                { id: "250g", name: "250g", available: true, featured: false },
                { id: "1lb", name: "1lb", available: true, featured: true },
                { id: "3lb", name: "3lb", available: false, featured: true },
                { id: "5lb", name: "5lb", available: true, featured: false },
                { id: "10lb", name: "10lb", available: true, featured: false }
            ],
            flavors: [
                { id: "chocolate", name: "Chocolate", available: true },
                { id: "matcha", name: "Matcha Green Tea", available: true },
                { id: "vanilla", name: "Vanilla", available: true },
                { id: "cafe-mocha", name: "Cafe Mocha", available: false },
                { id: "orange-yuzu", name: "Orange Yuzu", available: true }
            ]
        },
        stock: 150,
        flashSale: {
            active: true,
            endTime: "2025-11-04T12:24:00Z"
        }
    }
];

// Validation middleware
const validateErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }
    next();
};

/**
 * @route   GET /api/products
 * @desc    Get all products with pagination and filters
 * @access  Public
 */
router.get('/',
    [
        query('page').optional().isInt({ min: 1 }).toInt(),
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('search').optional().trim().escape(),
        query('minPrice').optional().isFloat({ min: 0 }).toFloat(),
        query('maxPrice').optional().isFloat({ min: 0 }).toFloat(),
        validateErrors
    ],
    async (req, res) => {
        try {
            const { page = 1, limit = 10, search, minPrice, maxPrice } = req.query;
            
            let filteredProducts = [...productsDB];
            
            // Search filter
            if (search) {
                filteredProducts = filteredProducts.filter(p => 
                    p.name.toLowerCase().includes(search.toLowerCase()) ||
                    p.shortDescription.toLowerCase().includes(search.toLowerCase())
                );
            }
            
            // Price filter
            if (minPrice) filteredProducts = filteredProducts.filter(p => p.price >= minPrice);
            if (maxPrice) filteredProducts = filteredProducts.filter(p => p.price <= maxPrice);
            
            // Pagination
            const startIndex = (page - 1) * limit;
            const endIndex = startIndex + limit;
            const paginatedProducts = filteredProducts.slice(startIndex, endIndex);
            
            res.json({
                success: true,
                data: {
                    products: paginatedProducts,
                    pagination: {
                        page,
                        limit,
                        total: filteredProducts.length,
                        totalPages: Math.ceil(filteredProducts.length / limit)
                    }
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
);

/**
 * @route   GET /api/products/:id
 * @desc    Get single product by ID
 * @access  Public
 */
router.get('/:id',
    [
        param('id').isInt().toInt(),
        validateErrors
    ],
    async (req, res) => {
        try {
            const product = productsDB.find(p => p.id === req.params.id);
            
            if (!product) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Product not found' 
                });
            }
            
            res.json({
                success: true,
                data: product
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
);

/**
 * @route   POST /api/products/check-availability
 * @desc    Check product variant availability
 * @access  Public
 */
router.post('/check-availability',
    [
        body('productId').isInt(),
        body('sizeId').notEmpty().trim(),
        body('flavorId').notEmpty().trim(),
        body('quantity').isInt({ min: 1 }),
        validateErrors
    ],
    async (req, res) => {
        try {
            const { productId, sizeId, flavorId, quantity } = req.body;
            
            const product = productsDB.find(p => p.id === productId);
            
            if (!product) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Product not found' 
                });
            }
            
            const size = product.variants.sizes.find(s => s.id === sizeId);
            const flavor = product.variants.flavors.find(f => f.id === flavorId);
            
            if (!size || !flavor) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'Invalid variant selection' 
                });
            }
            
            const available = size.available && flavor.available && product.stock >= quantity;
            
            res.json({
                success: true,
                data: {
                    available,
                    stock: product.stock,
                    message: available ? 'Product is available' : 'Product is not available with selected options'
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
);

module.exports = router;
