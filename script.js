/* ========================================
   TINYTOTS – FRONTEND SCRIPT (v2)
   ======================================== */

const API = 'http://localhost:3000';

// ── STATE ────────────────────────────────
let allProducts = [];
let cart = JSON.parse(localStorage.getItem('tinytots_cart') || '[]');
let activeCategory = 'All';
let currentUser = JSON.parse(localStorage.getItem('tinytots_user') || 'null');

// ── INIT ─────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadProducts();
  renderCart();
  setupEventListeners();
  updateNavUser();
});

// ── NAV USER STATE ───────────────────────
function updateNavUser() {
  if (currentUser) {
    document.getElementById('navGuest').style.display = 'none';
    document.getElementById('navUser').style.display = 'flex';
    const initial = (currentUser.name || currentUser.email || 'U')[0].toUpperCase();
    document.getElementById('userAvatar').textContent = initial;
    document.getElementById('dropdownName').textContent = currentUser.name || currentUser.email;
  } else {
    document.getElementById('navGuest').style.display = 'flex';
    document.getElementById('navUser').style.display = 'none';
  }
}

// ── PRODUCTS ─────────────────────────────
async function loadProducts() {
  try {
    const res = await fetch(`${API}/products`);
    allProducts = await res.json();
    renderProducts(allProducts);
  } catch (err) {
    document.getElementById('productsGrid').innerHTML = `
      <div class="no-data" style="grid-column:1/-1">
        <span>😔</span>
        <p>Could not load products. Is the server running?</p>
        <small>Run: node server.js</small>
      </div>`;
  }
}

function renderProducts(products) {
  const grid = document.getElementById('productsGrid');
  if (!products.length) {
    grid.innerHTML = `<div class="no-data" style="grid-column:1/-1"><span>🛍️</span><p>No products found in this category.</p></div>`;
    return;
  }
  const catEmojis = { Dresses:'👗', Shoes:'👟', Toys:'🧸', Feeding:'🍼', Accessories:'🎀', default:'🌟' };
  grid.innerHTML = products.map((p, i) => `
    <div class="product-card" style="animation-delay:${i * 0.07}s">
      <div class="product-img-wrap">
        ${p.image
          ? `<img src="${p.image}" alt="${p.name}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">`
          : ''}
        <div class="product-img-placeholder" style="${p.image ? 'display:none' : 'display:flex'}">
          ${catEmojis[p.category] || catEmojis.default}
        </div>
        <span class="product-badge">${p.category || 'New'}</span>
      </div>
      <div class="product-info">
        <div class="product-cat">${p.category || 'General'}</div>
        <div class="product-name">${p.name}</div>
        <div class="product-footer">
          <span class="product-price">₹${Number(p.price).toLocaleString('en-IN')}</span>
          <button class="add-cart-btn" onclick="addToCart('${p._id || p.id}', '${p.name}', ${p.price}, '${p.image || ''}', '${p.category || ''}')" title="Add to cart">+</button>
        </div>
      </div>
    </div>
  `).join('');
}

// ── CATEGORY FILTER ───────────────────────
function setupEventListeners() {
  document.querySelectorAll('.cat-card').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.cat-card').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.cat;
      const filtered = activeCategory === 'All'
        ? allProducts
        : allProducts.filter(p => p.category === activeCategory);
      renderProducts(filtered);
    });
  });

  document.getElementById('cartToggle').addEventListener('click', openCart);
  document.getElementById('closeCart').addEventListener('click', closeCart);
  document.getElementById('cartOverlay').addEventListener('click', closeCart);

  document.getElementById('checkoutBtn').addEventListener('click', () => {
    if (!currentUser) {
      closeCart();
      openAuthModal('login');
      showToast('⚠️ Please sign in to place an order!');
      return;
    }
    // Pre-fill from user profile
    document.getElementById('custName').value = currentUser.name || '';
    document.getElementById('custPhone').value = currentUser.phone || '';
    document.getElementById('custAddress').value = currentUser.address || '';
    closeCart();
    document.getElementById('checkoutOverlay').classList.add('open');
  });

  document.getElementById('closeCheckout').addEventListener('click', () => {
    document.getElementById('checkoutOverlay').classList.remove('open');
  });
  document.getElementById('checkoutOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('checkoutOverlay'))
      document.getElementById('checkoutOverlay').classList.remove('open');
  });

  document.getElementById('placeOrderBtn').addEventListener('click', placeOrder);

  document.getElementById('closeAuth').addEventListener('click', () => {
    document.getElementById('authOverlay').classList.remove('open');
  });
  document.getElementById('authOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('authOverlay'))
      document.getElementById('authOverlay').classList.remove('open');
  });

  // User avatar dropdown toggle
  const avatarWrap = document.getElementById('userAvatarWrap');
  if (avatarWrap) {
    avatarWrap.addEventListener('click', (e) => {
      e.stopPropagation();
      document.getElementById('userDropdown').classList.toggle('open');
    });
  }
  document.addEventListener('click', () => {
    const dd = document.getElementById('userDropdown');
    if (dd) dd.classList.remove('open');
  });

  // Enter key on auth forms
  document.getElementById('loginPassword').addEventListener('keydown', e => { if (e.key==='Enter') loginUser(); });
  document.getElementById('regPassword').addEventListener('keydown', e => { if (e.key==='Enter') registerUser(); });
}

// ── AUTH ─────────────────────────────────
function openAuthModal(tab = 'login') {
  switchTab(tab);
  document.getElementById('authOverlay').classList.add('open');
}

function switchTab(tab) {
  document.getElementById('loginTab').style.display = tab === 'login' ? '' : 'none';
  document.getElementById('registerTab').style.display = tab === 'register' ? '' : 'none';
  document.getElementById('loginError').textContent = '';
  document.getElementById('registerError').textContent = '';
}

async function loginUser() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value.trim();
  const errEl = document.getElementById('loginError');
  if (!email || !password) { errEl.textContent = '⚠️ Please enter email and password.'; return; }

  const btn = document.getElementById('loginBtn');
  btn.textContent = 'Signing in…'; btn.disabled = true;

  try {
    const res = await fetch(`${API}/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) { errEl.textContent = '⚠️ ' + (data.error || 'Invalid credentials'); return; }
    currentUser = data.user;
    localStorage.setItem('tinytots_user', JSON.stringify(currentUser));
    document.getElementById('authOverlay').classList.remove('open');
    updateNavUser();
    showToast(`Welcome back, ${currentUser.name || currentUser.email}! 🎉`);
  } catch {
    errEl.textContent = '❌ Server error. Is the server running?';
  } finally {
    btn.textContent = 'Sign In →'; btn.disabled = false;
  }
}

async function registerUser() {
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const phone = document.getElementById('regPhone').value.trim();
  const password = document.getElementById('regPassword').value.trim();
  const errEl = document.getElementById('registerError');

  if (!name || !email || !password) { errEl.textContent = '⚠️ Name, email and password are required.'; return; }
  if (password.length < 6) { errEl.textContent = '⚠️ Password must be at least 6 characters.'; return; }

  const btn = document.getElementById('registerBtn');
  btn.textContent = 'Creating…'; btn.disabled = true;

  try {
    const res = await fetch(`${API}/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, password })
    });
    const data = await res.json();
    if (!res.ok) { errEl.textContent = '⚠️ ' + (data.error || 'Registration failed'); return; }
    currentUser = data.user;
    localStorage.setItem('tinytots_user', JSON.stringify(currentUser));
    document.getElementById('authOverlay').classList.remove('open');
    updateNavUser();
    showToast(`Welcome to TinyTots, ${currentUser.name}! 🌸`);
  } catch {
    errEl.textContent = '❌ Server error. Is the server running?';
  } finally {
    btn.textContent = 'Create Account →'; btn.disabled = false;
  }
}

function logoutUser() {
  currentUser = null;
  localStorage.removeItem('tinytots_user');
  updateNavUser();
  showToast('You have been logged out. See you soon! 👋');
}

// ── MY ORDERS ────────────────────────────
async function openMyOrders() {
  document.getElementById('userDropdown').classList.remove('open');
  document.getElementById('myOrdersOverlay').classList.add('open');
  const container = document.getElementById('myOrdersList');
  container.innerHTML = `<div class="no-data"><div class="spinner" style="margin:0 auto 1rem"></div><p>Loading…</p></div>`;

  try {
    const res = await fetch(`${API}/users/${currentUser._id}/orders`);
    const orders = await res.json();
    if (!orders.length) {
      container.innerHTML = `<div class="no-data"><span>📭</span><p>No orders yet. Start shopping!</p></div>`;
      return;
    }
    container.innerHTML = orders.slice().reverse().map(o => {
      const shortId = (o._id || '').toString().slice(-6).toUpperCase();
      const itemsText = (o.items || []).map(i => `${i.name} ×${i.qty}`).join(', ');
      const date = new Date(o.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
      return `
        <div class="my-order-card">
          <div class="my-order-header">
            <span class="my-order-id">#${shortId}</span>
            <span class="status-badge status-${o.status}">${o.status}</span>
          </div>
          <div class="my-order-date">${date}</div>
          <div class="my-order-items">${itemsText}</div>
          <div class="my-order-total">Total: <strong style="color:var(--pink-500)">₹${(o.total||0).toLocaleString('en-IN')}</strong></div>
          <div class="my-order-address">📍 ${o.customer?.address || ''}</div>
        </div>`;
    }).join('');
  } catch {
    container.innerHTML = `<div class="no-data"><span>⚠️</span><p>Could not load orders.</p></div>`;
  }
}

// ── SETTINGS ─────────────────────────────
function openSettings() {
  document.getElementById('userDropdown').classList.remove('open');
  document.getElementById('settingsAvatar').textContent = (currentUser.name || currentUser.email || 'U')[0].toUpperCase();
  document.getElementById('settingsAvatarName').textContent = currentUser.name || currentUser.email;
  document.getElementById('settingsName').value = currentUser.name || '';
  document.getElementById('settingsEmail').value = currentUser.email || '';
  document.getElementById('settingsPhone').value = currentUser.phone || '';
  document.getElementById('settingsAddress').value = currentUser.address || '';
  document.getElementById('settingsPassword').value = '';
  document.getElementById('settingsError').textContent = '';
  document.getElementById('settingsSuccess').textContent = '';
  document.getElementById('settingsOverlay').classList.add('open');
}

async function saveSettings() {
  const name = document.getElementById('settingsName').value.trim();
  const phone = document.getElementById('settingsPhone').value.trim();
  const address = document.getElementById('settingsAddress').value.trim();
  const password = document.getElementById('settingsPassword').value.trim();
  const errEl = document.getElementById('settingsError');
  const sucEl = document.getElementById('settingsSuccess');
  errEl.textContent = ''; sucEl.textContent = '';

  if (!name) { errEl.textContent = '⚠️ Name cannot be empty.'; return; }
  if (password && password.length < 6) { errEl.textContent = '⚠️ Password must be at least 6 characters.'; return; }

  const body = { name, phone, address };
  if (password) body.password = password;

  try {
    const res = await fetch(`${API}/users/${currentUser._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) { errEl.textContent = '⚠️ ' + (data.error || 'Update failed'); return; }
    currentUser = { ...currentUser, ...data.user };
    localStorage.setItem('tinytots_user', JSON.stringify(currentUser));
    updateNavUser();
    document.getElementById('settingsAvatarName').textContent = currentUser.name;
    document.getElementById('settingsAvatar').textContent = currentUser.name[0].toUpperCase();
    sucEl.textContent = '✅ Profile updated successfully!';
    showToast('Profile saved! ✨');
  } catch {
    errEl.textContent = '❌ Server error.';
  }
}

// ── CART ──────────────────────────────────
function addToCart(id, name, price, image, category) {
  const existing = cart.find(i => i.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id, name, price: Number(price), image, category, qty: 1 });
  }
  saveCart();
  renderCart();
  openCart();
  showToast(`${name} added to cart! 🎉`);
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart();
  renderCart();
}

function updateQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) removeFromCart(id);
  else { saveCart(); renderCart(); }
}

function saveCart() {
  localStorage.setItem('tinytots_cart', JSON.stringify(cart));
  document.getElementById('cartCount').textContent = cart.reduce((s, i) => s + i.qty, 0);
}

function renderCart() {
  const container = document.getElementById('cartItems');
  const footer = document.getElementById('cartFooter');
  const count = cart.reduce((s, i) => s + i.qty, 0);
  document.getElementById('cartCount').textContent = count;

  if (!cart.length) {
    container.innerHTML = `<div class="empty-cart"><span>🛍️</span><p>Your cart is empty</p><small>Add some adorable items!</small></div>`;
    footer.style.display = 'none';
    return;
  }

  const catEmojis = { Dresses:'👗', Shoes:'👟', Toys:'🧸', Feeding:'🍼', Accessories:'🎀', default:'🌟' };
  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-img">
        ${item.image
          ? `<img src="${item.image}" alt="${item.name}" onerror="this.style.display='none'">`
          : (catEmojis[item.category] || catEmojis.default)}
      </div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">₹${(item.price * item.qty).toLocaleString('en-IN')}</div>
      </div>
      <div class="cart-qty">
        <button class="qty-btn" onclick="updateQty('${item.id}', -1)">−</button>
        <span class="qty-num">${item.qty}</span>
        <button class="qty-btn" onclick="updateQty('${item.id}', 1)">+</button>
      </div>
    </div>
  `).join('');

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  document.getElementById('cartTotal').textContent = `₹${total.toLocaleString('en-IN')}`;
  footer.style.display = 'block';
}

function openCart() {
  document.getElementById('cartDrawer').classList.add('open');
  document.getElementById('cartOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  document.getElementById('cartDrawer').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('open');
  document.body.style.overflow = '';
}

// ── ORDER ─────────────────────────────────
async function placeOrder() {
  const name = document.getElementById('custName').value.trim();
  const phone = document.getElementById('custPhone').value.trim();
  const address = document.getElementById('custAddress').value.trim();

  if (!name || !phone || !address) { showToast('⚠️ Please fill in all fields!'); return; }
  if (!cart.length) { showToast('Your cart is empty!'); return; }

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const order = {
    customer: { name, phone, address },
    items: cart.map(i => ({ id: i.id, name: i.name, price: i.price, qty: i.qty })),
    total,
    status: 'Pending',
    userId: currentUser ? currentUser._id : null
  };

  const btn = document.getElementById('placeOrderBtn');
  btn.textContent = 'Placing…';
  btn.disabled = true;

  try {
    const res = await fetch(`${API}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order)
    });
    if (!res.ok) throw new Error('Server error');

    cart = [];
    saveCart();
    renderCart();
    document.getElementById('custName').value = '';
    document.getElementById('custPhone').value = '';
    document.getElementById('custAddress').value = '';

    document.getElementById('checkoutOverlay').classList.remove('open');
    document.getElementById('successOverlay').classList.add('open');
  } catch (err) {
    showToast('❌ Failed to place order. Is the server running?');
  } finally {
    btn.textContent = '🎉 Place Order';
    btn.disabled = false;
  }
}

function closeSuccess() {
  document.getElementById('successOverlay').classList.remove('open');
}

// ── TOAST ─────────────────────────────────
let toastTimer;
function showToast(msg) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}
