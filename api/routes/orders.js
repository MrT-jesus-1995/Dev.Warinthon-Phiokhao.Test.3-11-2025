const express = require('express');
const router = express.Router();
const { body, param, validationResult } = require('express-validator');
const crypto = require('crypto');

// Mock database (replace with real database)
const ordersDB = new Map();

// Validation middleware
const validateErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }
    next();
};

// Generate order number
const generateOrderNumber = () => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `FW${timestamp}${random}`;
};

/**
 * @route   POST /api/orders
 * @desc    Create new order
 * @access  Public (should be authenticated in production)
 */
router.post('/',
    [
        body('items').isArray({ min: 1 }).withMessage('Cart must contain at least one item'),
        body('items.*.productId').isInt(),
        body('items.*.name').notEmpty().trim(),
        body('items.*.price').isFloat({ min: 0 }),
        body('items.*.quantity').isInt({ min: 1 }),
        body('items.*.sizeId').notEmpty().trim(),
        body('items.*.flavorId').notEmpty().trim(),
        body('customer.name').notEmpty().trim().escape(),
        body('customer.email').isEmail().normalizeEmail(),
        body('customer.phone').notEmpty().trim(),
        body('shipping.address').notEmpty().trim(),
        body('shipping.city').notEmpty().trim(),
        body('shipping.postalCode').notEmpty().trim(),
        body('shipping.country').notEmpty().trim(),
        body('paymentMethod').isIn(['credit_card', 'bank_transfer', 'cod', 'promptpay']),
        validateErrors
    ],
    async (req, res) => {
        try {
            const { items, customer, shipping, paymentMethod, notes } = req.body;
            
            // Calculate order totals
            const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const shippingFee = subtotal >= 1500 ? 0 : 50; // Free shipping over ฿1500
            const tax = (subtotal + shippingFee) * 0.07; // 7% VAT
            const total = subtotal + shippingFee + tax;
            const points = Math.floor(total * 0.1); // 10% points cashback
            
            // Create order
            const order = {
                orderNumber: generateOrderNumber(),
                status: 'pending',
                items: items.map(item => ({
                    ...item,
                    id: crypto.randomBytes(8).toString('hex')
                })),
                customer: {
                    ...customer,
                    customerId: req.headers['x-user-id'] || 'guest'
                },
                shipping,
                payment: {
                    method: paymentMethod,
                    status: 'pending',
                    amount: parseFloat(total.toFixed(2))
                },
                pricing: {
                    subtotal: parseFloat(subtotal.toFixed(2)),
                    shippingFee: parseFloat(shippingFee.toFixed(2)),
                    tax: parseFloat(tax.toFixed(2)),
                    total: parseFloat(total.toFixed(2)),
                    pointsEarned: points
                },
                notes: notes || '',
                timeline: [
                    {
                        status: 'pending',
                        timestamp: new Date(),
                        message: 'Order placed successfully'
                    }
                ],
                createdAt: new Date(),
                updatedAt: new Date()
            };
            
            // Save order
            ordersDB.set(order.orderNumber, order);
            
            res.status(201).json({
                success: true,
                data: order,
                message: 'Order created successfully'
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
);

/**
 * @route   GET /api/orders/:orderNumber
 * @desc    Get order details
 * @access  Public (should be authenticated in production)
 */
router.get('/:orderNumber',
    [
        param('orderNumber').notEmpty().trim().escape(),
        validateErrors
    ],
    async (req, res) => {
        try {
            const { orderNumber } = req.params;
            
            const order = ordersDB.get(orderNumber);
            
            if (!order) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Order not found' 
                });
            }
            
            res.json({
                success: true,
                data: order
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
);

/**
 * @route   PUT /api/orders/:orderNumber/status
 * @desc    Update order status (Admin only in production)
 * @access  Public (should be admin-authenticated in production)
 */
router.put('/:orderNumber/status',
    [
        param('orderNumber').notEmpty().trim().escape(),
        body('status').isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
        body('message').optional().trim(),
        validateErrors
    ],
    async (req, res) => {
        try {
            const { orderNumber } = req.params;
            const { status, message } = req.body;
            
            const order = ordersDB.get(orderNumber);
            
            if (!order) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Order not found' 
                });
            }
            
            // Update status
            order.status = status;
            order.updatedAt = new Date();
            
            // Add to timeline
            order.timeline.push({
                status,
                timestamp: new Date(),
                message: message || `Order status updated to ${status}`
            });
            
            // Update payment status if delivered
            if (status === 'delivered') {
                order.payment.status = 'completed';
            }
            
            ordersDB.set(orderNumber, order);
            
            res.json({
                success: true,
                data: order,
                message: 'Order status updated successfully'
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
);

/**
 * @route   GET /api/orders
 * @desc    Get all orders for a user
 * @access  Public (should be authenticated in production)
 */
router.get('/', async (req, res) => {
    try {
        const userId = req.headers['x-user-id'] || 'guest';
        
        // Filter orders by customer
        const userOrders = Array.from(ordersDB.values())
            .filter(order => order.customer.customerId === userId)
            .sort((a, b) => b.createdAt - a.createdAt);
        
        res.json({
            success: true,
            data: {
                orders: userOrders,
                total: userOrders.length
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
