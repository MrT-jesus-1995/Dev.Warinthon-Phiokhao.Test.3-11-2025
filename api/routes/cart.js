const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const crypto = require('crypto');

// Mock session storage (replace with Redis/Database in production)
const cartSessions = new Map();

// Validation middleware
const validateErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
    }
    next();
};

// Session middleware (simplified - use JWT/session management in production)
const getSessionId = (req) => {
    let sessionId = req.headers['x-session-id'];
    if (!sessionId) {
        sessionId = crypto.randomBytes(16).toString('hex');
    }
    return sessionId;
};

const getCart = (sessionId) => {
    if (!cartSessions.has(sessionId)) {
        cartSessions.set(sessionId, {
            items: [],
            createdAt: new Date(),
            updatedAt: new Date()
        });
    }
    return cartSessions.get(sessionId);
};

/**
 * @route   POST /api/cart/add
 * @desc    Add item to cart
 * @access  Public (with session)
 */
router.post('/add',
    [
        body('productId').isInt(),
        body('name').notEmpty().trim().escape(),
        body('price').isFloat({ min: 0 }),
        body('quantity').isInt({ min: 1 }),
        body('sizeId').notEmpty().trim(),
        body('flavorId').notEmpty().trim(),
        body('image').optional().trim(),
        validateErrors
    ],
    async (req, res) => {
        try {
            const sessionId = getSessionId(req);
            const cart = getCart(sessionId);
            
            const { productId, name, price, quantity, sizeId, flavorId, image } = req.body;
            
            // Check if item already exists with same variant
            const existingItemIndex = cart.items.findIndex(
                item => item.productId === productId && 
                        item.sizeId === sizeId && 
                        item.flavorId === flavorId
            );
            
            if (existingItemIndex > -1) {
                // Update quantity if exists
                cart.items[existingItemIndex].quantity += quantity;
                cart.items[existingItemIndex].updatedAt = new Date();
            } else {
                // Add new item
                cart.items.push({
                    id: crypto.randomBytes(8).toString('hex'),
                    productId,
                    name,
                    price,
                    quantity,
                    sizeId,
                    flavorId,
                    image,
                    addedAt: new Date(),
                    updatedAt: new Date()
                });
            }
            
            cart.updatedAt = new Date();
            
            // Calculate totals
            const subtotal = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
            
            res.json({
                success: true,
                data: {
                    sessionId,
                    cart: {
                        items: cart.items,
                        subtotal: parseFloat(subtotal.toFixed(2)),
                        itemCount
                    }
                },
                message: 'Item added to cart successfully'
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
);

/**
 * @route   PUT /api/cart/update
 * @desc    Update cart item quantity
 * @access  Public (with session)
 */
router.put('/update',
    [
        body('itemId').notEmpty().trim(),
        body('quantity').isInt({ min: 0 }),
        validateErrors
    ],
    async (req, res) => {
        try {
            const sessionId = getSessionId(req);
            const cart = getCart(sessionId);
            
            const { itemId, quantity } = req.body;
            
            const itemIndex = cart.items.findIndex(item => item.id === itemId);
            
            if (itemIndex === -1) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Item not found in cart' 
                });
            }
            
            if (quantity === 0) {
                // Remove item if quantity is 0
                cart.items.splice(itemIndex, 1);
            } else {
                // Update quantity
                cart.items[itemIndex].quantity = quantity;
                cart.items[itemIndex].updatedAt = new Date();
            }
            
            cart.updatedAt = new Date();
            
            // Calculate totals
            const subtotal = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
            
            res.json({
                success: true,
                data: {
                    cart: {
                        items: cart.items,
                        subtotal: parseFloat(subtotal.toFixed(2)),
                        itemCount
                    }
                },
                message: 'Cart updated successfully'
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
);

/**
 * @route   GET /api/cart
 * @desc    Get current cart
 * @access  Public (with session)
 */
router.get('/', async (req, res) => {
    try {
        const sessionId = getSessionId(req);
        const cart = getCart(sessionId);
        
        // Calculate totals
        const subtotal = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
        
        res.json({
            success: true,
            data: {
                sessionId,
                cart: {
                    items: cart.items,
                    subtotal: parseFloat(subtotal.toFixed(2)),
                    itemCount,
                    updatedAt: cart.updatedAt
                }
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

/**
 * @route   DELETE /api/cart/remove/:itemId
 * @desc    Remove item from cart
 * @access  Public (with session)
 */
router.delete('/remove/:itemId', async (req, res) => {
    try {
        const sessionId = getSessionId(req);
        const cart = getCart(sessionId);
        
        const { itemId } = req.params;
        
        const itemIndex = cart.items.findIndex(item => item.id === itemId);
        
        if (itemIndex === -1) {
            return res.status(404).json({ 
                success: false, 
                message: 'Item not found in cart' 
            });
        }
        
        cart.items.splice(itemIndex, 1);
        cart.updatedAt = new Date();
        
        // Calculate totals
        const subtotal = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
        
        res.json({
            success: true,
            data: {
                cart: {
                    items: cart.items,
                    subtotal: parseFloat(subtotal.toFixed(2)),
                    itemCount
                }
            },
            message: 'Item removed from cart'
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

/**
 * @route   DELETE /api/cart/clear
 * @desc    Clear entire cart
 * @access  Public (with session)
 */
router.delete('/clear', async (req, res) => {
    try {
        const sessionId = getSessionId(req);
        cartSessions.delete(sessionId);
        
        res.json({
            success: true,
            message: 'Cart cleared successfully'
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
