/**
 * TinyTots – Backend Server v2
 * Node.js + Express + MongoDB (via Mongoose)
 * Run: node server.js
 */

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// ── MIDDLEWARE ────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// ── MONGODB CONNECTION ────────────────────
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/tinytots';

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB');
    seedSampleData();
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });

// ── HELPERS ───────────────────────────────
function hashPassword(password) {
  return crypto.createHash('sha256').update(password + 'tinytots_salt').digest('hex');
}

// ── SCHEMAS ───────────────────────────────
const productSchema = new mongoose.Schema({
  name:      { type: String, required: true },
  price:     { type: Number, required: true },
  category:  { type: String, default: 'General' },
  image:     { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

const userSchema = new mongoose.Schema({
  name:      { type: String, required: true },
  email:     { type: String, required: true, unique: true, lowercase: true },
  phone:     { type: String, default: '' },
  address:   { type: String, default: '' },
  password:  { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  customer: {
    name:    { type: String, required: true },
    phone:   { type: String, required: true },
    address: { type: String, required: true }
  },
  items: [{
    id:    String,
    name:  String,
    price: Number,
    qty:   Number
  }],
  total:     { type: Number, required: true },
  status:    { type: String, default: 'Pending', enum: ['Pending', 'Shipped', 'Delivered'] },
  createdAt: { type: Date, default: Date.now }
});

const Product = mongoose.model('Product', productSchema);
const User    = mongoose.model('User', userSchema);
const Order   = mongoose.model('Order', orderSchema);

// ── ROUTES: PRODUCTS ──────────────────────
app.get('/products', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products', details: err.message });
  }
});

app.post('/products', async (req, res) => {
  try {
    const { name, price, category, image } = req.body;
    if (!name || price === undefined) return res.status(400).json({ error: 'Name and price are required' });
    const product = new Product({ name, price, category, image });
    const saved = await product.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create product', details: err.message });
  }
});

app.delete('/products/:id', async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Product not found' });
    res.json({ message: 'Product deleted', id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product', details: err.message });
  }
});

// ── ROUTES: USERS ────────────────────────
// Register
app.post('/users/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: 'Email already registered. Please login.' });

    const user = new User({ name, email, phone: phone || '', password: hashPassword(password) });
    const saved = await user.save();
    const safeUser = { _id: saved._id, name: saved.name, email: saved.email, phone: saved.phone, address: saved.address };
    console.log(`👤 New user registered: ${email}`);
    res.status(201).json({ user: safeUser });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed', details: err.message });
  }
});

// Login
app.post('/users/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || user.password !== hashPassword(password)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const safeUser = { _id: user._id, name: user.name, email: user.email, phone: user.phone, address: user.address };
    console.log(`🔐 User logged in: ${email}`);
    res.json({ user: safeUser });
  } catch (err) {
    res.status(500).json({ error: 'Login failed', details: err.message });
  }
});

// Update user profile
app.put('/users/:id', async (req, res) => {
  try {
    const { name, phone, address, password } = req.body;
    const update = {};
    if (name) update.name = name;
    if (phone !== undefined) update.phone = phone;
    if (address !== undefined) update.address = address;
    if (password) {
      if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
      update.password = hashPassword(password);
    }
    const updated = await User.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!updated) return res.status(404).json({ error: 'User not found' });
    const safeUser = { _id: updated._id, name: updated.name, email: updated.email, phone: updated.phone, address: updated.address };
    res.json({ user: safeUser });
  } catch (err) {
    res.status(500).json({ error: 'Update failed', details: err.message });
  }
});

// Get user's orders
app.get('/users/:id/orders', async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.params.id }).sort({ createdAt: 1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user orders', details: err.message });
  }
});

// ── ROUTES: ORDERS ────────────────────────
app.post('/orders', async (req, res) => {
  try {
    const { customer, items, total, userId } = req.body;
    if (!customer?.name || !customer?.phone || !customer?.address) {
      return res.status(400).json({ error: 'Customer details are required' });
    }
    if (!items || !items.length) {
      return res.status(400).json({ error: 'Order must have at least one item' });
    }
    const order = new Order({ customer, items, total, status: 'Pending', userId: userId || null });
    const saved = await order.save();
    console.log(`🛒 New order from ${customer.name} — ₹${total}`);
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create order', details: err.message });
  }
});

app.get('/orders', async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: 1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders', details: err.message });
  }
});

app.put('/orders/:id', async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Pending', 'Shipped', 'Delivered'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(', ')}` });
    }
    const updated = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!updated) return res.status(404).json({ error: 'Order not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update order', details: err.message });
  }
});

// ── ROUTES: ADMIN USERS LIST ───────────────
app.get('/admin/users', async (req, res) => {
  try {
    const users = await User.find({}, '-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// ── HEALTH CHECK ──────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});

// ── SEED SAMPLE DATA ──────────────────────
async function seedSampleData() {
  const count = await Product.countDocuments();
  if (count > 0) return;

  const samples = [
    { name: 'Soft Pink Bunny Onesie', price: 449, category: 'Dresses', image: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=400&h=400&fit=crop' },
    { name: 'Baby Floral Summer Dress', price: 599, category: 'Dresses', image: 'https://images.unsplash.com/photo-1519689680058-324335c77eba?w=400&h=400&fit=crop' },
    { name: 'Tiny Steps First Walkers', price: 799, category: 'Shoes', image: 'https://images.unsplash.com/photo-1582552938357-32b906df40cb?w=400&h=400&fit=crop' },
    { name: 'Plush Rainbow Sneakers', price: 649, category: 'Shoes', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop' },
    { name: 'Giant Huggable Teddy Bear', price: 999, category: 'Toys', image: 'https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=400&h=400&fit=crop' },
    { name: 'Musical Mobile Carousel', price: 1199, category: 'Toys', image: 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=400&h=400&fit=crop' },
    { name: 'Anti-Colic Feeding Bottle Set', price: 349, category: 'Feeding', image: 'https://images.unsplash.com/photo-1584620879978-c6f7a3fd7aee?w=400&h=400&fit=crop' },
    { name: 'Soft Silicone Spoon Set', price: 249, category: 'Feeding', image: 'https://images.unsplash.com/photo-1563177978-4c5ec9a7b4a6?w=400&h=400&fit=crop' },
    { name: 'Satin Pink Hair Bow Set', price: 199, category: 'Accessories', image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=400&h=400&fit=crop' },
    { name: 'Organic Cotton Swaddle Blanket', price: 699, category: 'Accessories', image: 'https://images.unsplash.com/photo-1519689680058-324335c77eba?w=400&h=400&fit=crop' },
  ];

  await Product.insertMany(samples);
  console.log(`🌱 Seeded ${samples.length} sample products`);
}

// ── START SERVER ──────────────────────────
app.listen(PORT, () => {
  console.log(`\n🍼 TinyTots server running at http://localhost:${PORT}`);
  console.log(`🏠 Store:  http://localhost:${PORT}/index.html`);
  console.log(`👤 Admin:  http://localhost:${PORT}/admin.html`);
  console.log(`📡 API:    http://localhost:${PORT}/products\n`);
});
