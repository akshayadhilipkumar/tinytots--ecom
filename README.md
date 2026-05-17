# 🍼 TinyTots – Baby Products eCommerce

A full-stack eCommerce app for selling baby products with a soft pink pastel theme.

---

## 📁 Project Structure

```
tinytots/
├── index.html       ← Customer storefront
├── admin.html       ← Admin dashboard
├── style.css        ← Shared styles (pink pastel theme)
├── script.js        ← Customer frontend logic
├── admin.js         ← Admin dashboard logic
├── server.js        ← Node.js + Express backend
├── package.json     ← Dependencies
└── README.md
```

---

## ⚙️ Setup & Running

### 1. Prerequisites
- **Node.js** v16+ → https://nodejs.org
- **MongoDB** running locally → https://www.mongodb.com/try/download/community
  - Or a **MongoDB Atlas** cloud URI (free at https://atlas.mongodb.com)

### 2. Install Dependencies
```bash
cd tinytots
npm install
```

### 3. Configure MongoDB (if using Atlas)
Open `server.js` and update line:
```js
const MONGO_URI = 'mongodb://localhost:27017/tinytots';
// Replace with your Atlas URI:
// const MONGO_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/tinytots';
```

### 4. Start the Server
```bash
npm start
# or for auto-reload during development:
npm run dev
```

### 5. Open in Browser
| Page       | URL                                    |
|------------|----------------------------------------|
| 🏠 Store   | http://localhost:3000/index.html       |
| 👤 Admin   | http://localhost:3000/admin.html       |
| 📡 API     | http://localhost:3000/products         |

---

## 🔐 Admin Login
| Field    | Value         |
|----------|---------------|
| Username | `admin`       |
| Password | `tinytots123` |

*(Change these in `admin.js` → top of file)*

---

## 📡 API Endpoints

| Method | Endpoint          | Description           |
|--------|-------------------|-----------------------|
| GET    | `/products`       | Fetch all products    |
| POST   | `/products`       | Add a product         |
| DELETE | `/products/:id`   | Delete a product      |
| GET    | `/orders`         | Fetch all orders      |
| POST   | `/orders`         | Create an order       |
| PUT    | `/orders/:id`     | Update order status   |
| GET    | `/health`         | Server health check   |

---

## ✨ Features

### Customer Store
- 🏠 Hero banner with animated baby illustrations
- 🗂️ Category filter (Dresses, Shoes, Toys, Feeding, Accessories)
- 🛍️ Product grid loaded from database
- 🛒 Slide-out cart drawer with qty controls
- 📦 Checkout with name, phone, address
- 🎊 Order success animation

### Admin Dashboard
- 🔐 Session-based login
- 📊 Overview stats (products, orders, revenue)
- ➕ Add / 🗑️ Delete products
- 📋 View all orders in table
- 🔄 Update order status (Pending → Shipped → Delivered)

---

## 🌱 Sample Data
On first run, 10 sample products are automatically seeded into the database.

---

## 🛠️ Tech Stack
| Layer     | Tech                         |
|-----------|------------------------------|
| Frontend  | HTML5, CSS3, Vanilla JS      |
| Backend   | Node.js, Express.js          |
| Database  | MongoDB + Mongoose           |
| Fonts     | Playfair Display + Nunito    |

---

Made with 💕 for little ones.
