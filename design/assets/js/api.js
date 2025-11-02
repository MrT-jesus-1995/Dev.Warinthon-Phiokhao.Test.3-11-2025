// API Configuration
const API_BASE_URL = 'http://localhost:3002/api';

// Session Management
const getSessionId = () => {
    let sessionId = localStorage.getItem('fitwhey_session_id');
    if (!sessionId) {
        sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('fitwhey_session_id', sessionId);
    }
    return sessionId;
};

// API Helper Function
async function apiRequest(endpoint, options = {}) {
    const sessionId = getSessionId();
    
    const config = {
        headers: {
            'Content-Type': 'application/json',
            'x-session-id': sessionId,
            ...options.headers
        },
        ...options
    };

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || 'API request failed');
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Products API
const ProductsAPI = {
    // Get all products
    getAll: async (params = {}) => {
        const queryString = new URLSearchParams(params).toString();
        return await apiRequest(`/products${queryString ? '?' + queryString : ''}`);
    },

    // Get single product
    getById: async (id) => {
        return await apiRequest(`/products/${id}`);
    },

    // Check availability
    checkAvailability: async (data) => {
        return await apiRequest('/products/check-availability', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }
};

// Cart API
const CartAPI = {
    // Add item to cart
    add: async (item) => {
        return await apiRequest('/cart/add', {
            method: 'POST',
            body: JSON.stringify(item)
        });
    },

    // Update cart item
    update: async (itemId, quantity) => {
        return await apiRequest('/cart/update', {
            method: 'PUT',
            body: JSON.stringify({ itemId, quantity })
        });
    },

    // Get cart
    get: async () => {
        return await apiRequest('/cart');
    },

    // Remove item
    remove: async (itemId) => {
        return await apiRequest(`/cart/remove/${itemId}`, {
            method: 'DELETE'
        });
    },

    // Clear cart
    clear: async () => {
        return await apiRequest('/cart/clear', {
            method: 'DELETE'
        });
    }
};

// Orders API
const OrdersAPI = {
    // Create order
    create: async (orderData) => {
        return await apiRequest('/orders', {
            method: 'POST',
            body: JSON.stringify(orderData)
        });
    },

    // Get order by number
    getByNumber: async (orderNumber) => {
        return await apiRequest(`/orders/${orderNumber}`);
    },

    // Get all orders
    getAll: async () => {
        return await apiRequest('/orders');
    },

    // Update order status
    updateStatus: async (orderNumber, status, message) => {
        return await apiRequest(`/orders/${orderNumber}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status, message })
        });
    }
};

// Cart UI Helper
const CartUI = {
    // Update cart badge count
    updateBadge: (count) => {
        const badges = document.querySelectorAll('.noti-count');
        badges.forEach(badge => {
            if (badge.closest('ion-button').querySelector('img[src*="cart"]')) {
                badge.textContent = count;
                badge.style.display = count > 0 ? 'block' : 'none';
            }
        });
    },

    // Show notification
    showNotification: (message, type = 'success') => {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            background: ${type === 'success' ? '#27ae60' : '#e74c3c'};
            color: white;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            z-index: 10000;
            animation: slideIn 0.3s ease;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
};

// Initialize cart on page load
document.addEventListener('DOMContentLoaded', async () => {
    try {
        const cartData = await CartAPI.get();
        if (cartData.success && cartData.data.cart) {
            CartUI.updateBadge(cartData.data.cart.itemCount);
        }
    } catch (error) {
        console.error('Failed to load cart:', error);
    }
});

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);
