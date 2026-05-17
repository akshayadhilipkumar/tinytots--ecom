/* ========================================
   TINYTOTS – ADMIN SCRIPT
   ======================================== */

const API = 'http://localhost:3000';
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'tinytots123';

// ── AUTH ──────────────────────────────────
function doLogin() {
  const user = document.getElementById('loginUser').value.trim();
  const pass = document.getElementById('loginPass').value.trim();
  if (user === ADMIN_USER && pass === ADMIN_PASS) {
    sessionStorage.setItem('tinytots_admin', '1');
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('dashboard').style.display = 'block';
    initDashboard();
  } else {
    document.getElementById('loginError').style.display = 'block';
    setTimeout(() => document.getElementById('loginError').style.display = 'none', 3000);
  }
}

function doLogout() {
  sessionStorage.removeItem('tinytots_admin');
  document.getElementById('dashboard').style.display = 'none';
  document.getElementById('loginPage').style.display = 'flex';
  document.getElementById('loginUser').value = '';
  document.getElementById('loginPass').value = '';
}

// Allow Enter key on login form
document.addEventListener('DOMContentLoaded', () => {
  // Check session
  if (sessionStorage.getItem('tinytots_admin')) {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('dashboard').style.display = 'block';
    initDashboard();
  }

  ['loginUser', 'loginPass'].forEach(id => {
    document.getElementById(id).addEventListener('keydown', e => {
      if (e.key === 'Enter') doLogin();
    });
  });
});

// ── NAVIGATION ────────────────────────────
function showSection(name) {
  document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
  document.getElementById(`sec-${name}`).classList.add('active');
  event.currentTarget.classList.add('active');

  if (name === 'products') loadAdminProducts();
  if (name === 'orders') loadOrders();
  if (name === 'users') loadAdminUsers();
}

// ── INIT DASHBOARD ────────────────────────
async function initDashboard() {
  await Promise.all([loadStats(), loadOverviewOrders()]);
}

async function loadStats() {
  try {
    const [pRes, oRes, uRes] = await Promise.all([
      fetch(`${API}/products`),
      fetch(`${API}/orders`),
      fetch(`${API}/admin/users`)
    ]);
    const products = await pRes.json();
    const orders = await oRes.json();
    const users = await uRes.json();

    const pending = orders.filter(o => o.status === 'Pending').length;
    const revenue = orders.reduce((s, o) => s + (o.total || 0), 0);

    document.getElementById('statProducts').textContent = products.length;
    document.getElementById('statOrders').textContent = orders.length;
    document.getElementById('statPending').textContent = pending;
    document.getElementById('statUsers').textContent = users.length;
    document.getElementById('statRevenue').textContent = `₹${revenue.toLocaleString('en-IN')}`;
  } catch {
    ['statProducts','statOrders','statPending','statUsers','statRevenue'].forEach(id => {
      document.getElementById(id).textContent = '!';
    });
  }
}

async function loadOverviewOrders() {
  try {
    const res = await fetch(`${API}/orders`);
    const orders = await res.json();
    const recent = orders.slice(-5).reverse();
    const container = document.getElementById('overviewOrders');
    if (!recent.length) {
      container.innerHTML = `<div class="no-data"><span>📦</span><p>No orders yet.</p></div>`;
      return;
    }
    container.innerHTML = `
      <div class="orders-table-wrap" style="margin-top:1rem">
        <table class="orders-table">
          <thead><tr><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>
            ${recent.map(o => `
              <tr>
                <td><strong>${o.customer?.name || '—'}</strong><br/><small style="color:var(--text-light)">${o.customer?.phone || ''}</small></td>
                <td>${(o.items || []).length} item(s)</td>
                <td style="color:var(--pink-500);font-weight:700">₹${(o.total || 0).toLocaleString('en-IN')}</td>
                <td><span class="status-badge status-${o.status}">${o.status}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>`;
  } catch {
    document.getElementById('overviewOrders').innerHTML = `<p style="color:var(--text-light);padding:1rem">Could not load orders.</p>`;
  }
}

// ── PRODUCTS ──────────────────────────────
async function addProduct() {
  const name = document.getElementById('pName').value.trim();
  const price = document.getElementById('pPrice').value.trim();
  const category = document.getElementById('pCategory').value;
  const image = document.getElementById('pImage').value.trim();

  if (!name || !price || !category) {
    showToast('⚠️ Please fill in name, price and category.');
    return;
  }

  const btn = document.getElementById('addProductBtn');
  btn.textContent = 'Adding…';
  btn.disabled = true;

  try {
    const res = await fetch(`${API}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, price: Number(price), category, image })
    });
    if (!res.ok) throw new Error();
    showToast('✅ Product added successfully!');
    document.getElementById('pName').value = '';
    document.getElementById('pPrice').value = '';
    document.getElementById('pCategory').value = '';
    document.getElementById('pImage').value = '';
    loadAdminProducts();
    loadStats();
  } catch {
    showToast('❌ Failed to add product.');
  } finally {
    btn.textContent = 'Add Product ✓';
    btn.disabled = false;
  }
}

async function loadAdminProducts() {
  const grid = document.getElementById('adminProductsGrid');
  grid.innerHTML = `<div class="no-data" style="grid-column:1/-1"><div class="spinner"></div></div>`;
  try {
    const res = await fetch(`${API}/products`);
    const products = await res.json();
    if (!products.length) {
      grid.innerHTML = `<div class="no-data" style="grid-column:1/-1"><span>🧸</span><p>No products yet. Add one above!</p></div>`;
      return;
    }
    const catEmojis = { Dresses:'👗', Shoes:'👟', Toys:'🧸', Feeding:'🍼', Accessories:'🎀', default:'🌟' };
    grid.innerHTML = products.map(p => `
      <div class="admin-product-card">
        <div class="admin-product-img">
          ${p.image
            ? `<img src="${p.image}" alt="${p.name}" onerror="this.style.display='none';this.parentElement.innerHTML+='<span style=font-size:3rem>${catEmojis[p.category]||catEmojis.default}</span>'">`
            : `<span style="font-size:3rem">${catEmojis[p.category] || catEmojis.default}</span>`}
        </div>
        <div class="admin-product-info">
          <div class="product-name" style="font-family:var(--font-display);font-size:0.9rem;margin-bottom:0.3rem">${p.name}</div>
          <div style="color:var(--pink-500);font-weight:700;font-size:0.95rem">₹${Number(p.price).toLocaleString('en-IN')}</div>
          <div style="color:var(--text-light);font-size:0.75rem;margin-top:0.2rem">${p.category || 'General'}</div>
        </div>
        <button class="delete-btn" onclick="deleteProduct('${p._id || p.id}', this)" title="Delete product">✕</button>
      </div>
    `).join('');
  } catch {
    grid.innerHTML = `<div class="no-data" style="grid-column:1/-1"><span>⚠️</span><p>Failed to load products.</p></div>`;
  }
}

async function deleteProduct(id, btn) {
  if (!confirm('Delete this product?')) return;
  try {
    const res = await fetch(`${API}/products/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error();
    btn.closest('.admin-product-card').style.animation = 'fadeOut 0.3s ease forwards';
    setTimeout(() => { loadAdminProducts(); loadStats(); }, 300);
    showToast('🗑️ Product deleted.');
  } catch {
    showToast('❌ Failed to delete product.');
  }
}

// ── ORDERS ────────────────────────────────
async function loadOrders() {
  const tbody = document.getElementById('ordersTableBody');
  tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:3rem;color:var(--text-light)"><div class="spinner" style="margin:0 auto 1rem"></div>Loading…</td></tr>`;
  try {
    const res = await fetch(`${API}/orders`);
    const orders = await res.json();
    if (!orders.length) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="no-data"><span>📦</span><p>No orders yet.</p></div></td></tr>`;
      return;
    }
    tbody.innerHTML = orders.slice().reverse().map(o => {
      const shortId = (o._id || o.id || '').toString().slice(-6).toUpperCase() || '—';
      const itemsList = (o.items || []).map(i => `${i.name} ×${i.qty}`).join(', ');
      return `
        <tr>
          <td><code style="background:var(--pink-50);padding:2px 8px;border-radius:6px;font-size:0.75rem">#${shortId}</code></td>
          <td>
            <strong>${o.customer?.name || '—'}</strong><br/>
            <small style="color:var(--text-light)">${o.customer?.address || ''}</small>
          </td>
          <td>${o.customer?.phone || '—'}</td>
          <td style="max-width:200px;font-size:0.8rem;color:var(--text-mid)">${itemsList || '—'}</td>
          <td style="color:var(--pink-500);font-weight:700">₹${(o.total || 0).toLocaleString('en-IN')}</td>
          <td><span class="status-badge status-${o.status}" id="badge-${o._id || o.id}">${o.status}</span></td>
          <td>
            <select class="status-select" onchange="updateOrderStatus('${o._id || o.id}', this.value)">
              <option ${o.status==='Pending' ?'selected':''}>Pending</option>
              <option ${o.status==='Shipped' ?'selected':''}>Shipped</option>
              <option ${o.status==='Delivered'?'selected':''}>Delivered</option>
            </select>
          </td>
        </tr>`;
    }).join('');
  } catch {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--text-light)">⚠️ Could not load orders. Is the server running?</td></tr>`;
  }
}

async function updateOrderStatus(id, status) {
  try {
    const res = await fetch(`${API}/orders/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    if (!res.ok) throw new Error();
    const badge = document.getElementById(`badge-${id}`);
    if (badge) {
      badge.className = `status-badge status-${status}`;
      badge.textContent = status;
    }
    showToast(`✅ Order status updated to "${status}"`);
    loadStats();
  } catch {
    showToast('❌ Failed to update order status.');
  }
}

// ── USERS ─────────────────────────────────
async function loadAdminUsers() {
  const container = document.getElementById('adminUsersList');
  container.innerHTML = `<div class="no-data"><div class="spinner" style="margin:0 auto 1rem"></div><p>Loading…</p></div>`;
  try {
    const res = await fetch(`${API}/admin/users`);
    const users = await res.json();
    if (!users.length) {
      container.innerHTML = `<div class="no-data"><span>👥</span><p>No registered users yet.</p></div>`;
      return;
    }
    container.innerHTML = users.map(u => `
      <div class="admin-user-row">
        <div class="admin-user-avatar">${(u.name || u.email || 'U')[0].toUpperCase()}</div>
        <div class="admin-user-info">
          <div class="admin-user-name">${u.name}</div>
          <div class="admin-user-email">📧 ${u.email}</div>
          ${u.phone ? `<div class="admin-user-phone">📱 ${u.phone}</div>` : ''}
          ${u.address ? `<div class="admin-user-phone">📍 ${u.address}</div>` : ''}
        </div>
        <div style="font-size:0.72rem;color:var(--text-light);text-align:right">
          Joined<br/>${new Date(u.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}
        </div>
      </div>
    `).join('');
  } catch {
    container.innerHTML = `<div class="no-data"><span>⚠️</span><p>Failed to load users.</p></div>`;
  }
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
