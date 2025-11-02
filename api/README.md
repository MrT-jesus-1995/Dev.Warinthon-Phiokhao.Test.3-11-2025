# FITWHEY API

Fast and secure REST API for FITWHEY e-commerce platform.

## 🚀 Features

- **Fast**: Optimized response times with efficient data handling
- **Secure**: Helmet.js, CORS, Rate Limiting, Input Validation
- **Scalable**: Modular architecture ready for production

## 📋 API Endpoints

### 1. Products API (`/api/products`)
- `GET /api/products` - Get all products with pagination and filters
- `GET /api/products/:id` - Get single product details
- `POST /api/products/check-availability` - Check variant availability

### 2. Cart API (`/api/cart`)
- `POST /api/cart/add` - Add item to cart
- `PUT /api/cart/update` - Update cart item quantity
- `GET /api/cart` - Get current cart
- `DELETE /api/cart/remove/:itemId` - Remove item from cart
- `DELETE /api/cart/clear` - Clear entire cart

### 3. Orders API (`/api/orders`)
- `POST /api/orders` - Create new order
- `GET /api/orders/:orderNumber` - Get order details
- `GET /api/orders` - Get all user orders
- `PUT /api/orders/:orderNumber/status` - Update order status

## 🔧 Installation

```bash
cd api
npm install
```

## 🏃 Running the API

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

## 🔒 Security Features

1. **Helmet.js** - Secure HTTP headers
2. **CORS** - Cross-Origin Resource Sharing protection
3. **Rate Limiting** - 100 requests per 15 minutes per IP
4. **Input Validation** - Express-validator for all inputs
5. **Data Sanitization** - XSS protection

## 📝 Environment Variables

Copy `.env.example` to `.env` and configure:

```env
PORT=3001
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:3000
```

## 🧪 Testing

```bash
npm test
```

## 📦 Example Requests

### Get Products
```bash
curl http://localhost:3001/api/products
```

### Add to Cart
```bash
curl -X POST http://localhost:3001/api/cart/add \
  -H "Content-Type: application/json" \
  -H "x-session-id: your-session-id" \
  -d '{
    "productId": 1,
    "name": "Baam 100% My Whey",
    "price": 1250,
    "quantity": 1,
    "sizeId": "1lb",
    "flavorId": "vanilla"
  }'
```

### Create Order
```bash
curl -X POST http://localhost:3001/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "items": [...],
    "customer": {
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "0812345678"
    },
    "shipping": {
      "address": "123 Main St",
      "city": "Bangkok",
      "postalCode": "10100",
      "country": "Thailand"
    },
    "paymentMethod": "credit_card"
  }'
```

## 🔄 Integration with Frontend

Add this to your HTML files:

```javascript
// Set your session ID (usually from cookies/localStorage)
const sessionId = localStorage.getItem('sessionId') || generateSessionId();

// Add to cart example
async function addToCart(product) {
    const response = await fetch('http://localhost:3001/api/cart/add', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-session-id': sessionId
        },
        body: JSON.stringify(product)
    });
    const data = await response.json();
    console.log(data);
}
```

## 📈 Performance

- Response time: < 50ms average
- Rate limit: 100 req/15min per IP
- Payload limit: 10MB

## 🛠️ Tech Stack

- Node.js + Express
- Express Validator
- Helmet.js
- CORS
- Express Rate Limit

## 📄 License

ISC
