// Rental Property Management System - Main Application JavaScript

// API Configuration
const API_BASE_URL = '/api';

// Global state
let currentUser = null;
let authToken = null;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
});

// Authentication Functions
function checkAuth() {
  authToken = localStorage.getItem('authToken');
  
  if (!authToken) {
    showLoginPage();
    return;
  }

  // Verify token and get user info
  fetch(`${API_BASE_URL}/auth/me`, {
    headers: {
      'Authorization': `Bearer ${authToken}`
    }
  })
  .then(response => {
    if (!response.ok) {
      throw new Error('Invalid token');
    }
    return response.json();
  })
  .then(data => {
    currentUser = data.user;
    showDashboard();
  })
  .catch(error => {
    console.error('Auth error:', error);
    logout();
  });
}

function login(username, password) {
  return fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ username, password })
  })
  .then(response => response.json())
  .then(data => {
    if (data.token) {
      authToken = data.token;
      currentUser = data.user;
      localStorage.setItem('authToken', authToken);
      showDashboard();
      return true;
    } else {
      throw new Error(data.error || 'Login failed');
    }
  });
}

function logout() {
  authToken = null;
  currentUser = null;
  localStorage.removeItem('authToken');
  showLoginPage();
}

// API Helper Functions
function apiRequest(endpoint, options = {}) {
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`
    }
  };

  return fetch(`${API_BASE_URL}${endpoint}`, {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options.headers
    }
  })
  .then(response => {
    if (response.status === 401) {
      logout();
      throw new Error('Unauthorized');
    }
    return response.json();
  });
}

// Page Navigation
function showLoginPage() {
  document.body.innerHTML = `
    <div class="login-container">
      <div class="login-card">
        <div class="login-header">
          <h1>🏢 Rental Pro</h1>
          <p>Property Management System</p>
        </div>
        <div id="login-alert"></div>
        <form id="login-form">
          <div class="form-group">
            <label class="form-label">Username</label>
            <input type="text" class="form-control" id="username" required>
          </div>
          <div class="form-group">
            <label class="form-label">Password</label>
            <input type="password" class="form-control" id="password" required>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%;">
            Login
          </button>
        </form>
        <div style="margin-top: 20px; padding: 15px; background-color: #f3f4f6; border-radius: 6px; font-size: 0.875rem;">
          <strong>Demo Accounts:</strong><br>
          Admin: admin / password123<br>
          Manager: manager1 / password123<br>
          Viewer: viewer1 / password123
        </div>
      </div>
    </div>
  `;

  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    login(username, password)
      .catch(error => {
        showAlert('login-alert', error.message, 'danger');
      });
  });
}

function showDashboard() {
  document.body.innerHTML = `
    <div class="app-container">
      <aside class="sidebar">
        <div class="sidebar-header">
          <h2>🏢 Rental Pro</h2>
          <div class="user-info">
            <div>${currentUser.full_name}</div>
            <span class="user-role">${currentUser.role}</span>
          </div>
        </div>
        <nav>
          <ul class="nav-menu">
            <li class="nav-item">
              <a href="#" class="nav-link active" onclick="loadDashboard(); return false;">
                <i>📊</i> Dashboard
              </a>
            </li>
            <li class="nav-item">
              <a href="#" class="nav-link" onclick="loadProperties(); return false;">
                <i>🏠</i> Properties
              </a>
            </li>
            <li class="nav-item">
              <a href="#" class="nav-link" onclick="loadTenants(); return false;">
                <i>👥</i> Tenants
              </a>
            </li>
            <li class="nav-item">
              <a href="#" class="nav-link" onclick="loadLeases(); return false;">
                <i>📄</i> Leases
              </a>
            </li>
            <li class="nav-item">
              <a href="#" class="nav-link" onclick="loadPayments(); return false;">
                <i>💰</i> Payments
              </a>
            </li>
            <li class="nav-item">
              <a href="#" class="nav-link" onclick="loadMaintenance(); return false;">
                <i>🔧</i> Maintenance
              </a>
            </li>
            ${currentUser.role === 'admin' ? `
            <li class="nav-item">
              <a href="#" class="nav-link" onclick="loadUsers(); return false;">
                <i>👤</i> Users
              </a>
            </li>
            ` : ''}
            <li class="nav-item" style="margin-top: 20px;">
              <a href="#" class="nav-link" onclick="logout(); return false;">
                <i>🚪</i> Logout
              </a>
            </li>
          </ul>
        </nav>
      </aside>
      <main class="main-content" id="main-content">
        <div class="spinner"></div>
      </main>
    </div>
  `;

  loadDashboard();
}

// Dashboard
function loadDashboard() {
  setActiveNav(0);
  
  Promise.all([
    apiRequest('/properties/stats/summary'),
    apiRequest('/tenants/stats/summary'),
    apiRequest('/leases/stats/summary'),
    apiRequest('/payments/stats/summary'),
    apiRequest('/leases/alerts/expiring'),
    apiRequest('/payments/alerts/overdue')
  ])
  .then(([propStats, tenantStats, leaseStats, paymentStats, expiringLeases, overduePayments]) => {
    document.getElementById('main-content').innerHTML = `
      <div class="content-header">
        <h1>Dashboard</h1>
        <div class="text-secondary">Welcome back, ${currentUser.full_name}</div>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-card-header">
            <span class="stat-card-title">Total Properties</span>
            <div class="stat-card-icon" style="background-color: #dbeafe; color: #1e40af;">🏠</div>
          </div>
          <div class="stat-card-value">${propStats.stats.total_properties || 0}</div>
          <div class="stat-card-footer">
            ${propStats.stats.occupied || 0} Occupied • ${propStats.stats.available || 0} Available
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card-header">
            <span class="stat-card-title">Active Tenants</span>
            <div class="stat-card-icon" style="background-color: #d1fae5; color: #065f46;">👥</div>
          </div>
          <div class="stat-card-value">${tenantStats.stats.active || 0}</div>
          <div class="stat-card-footer">
            ${tenantStats.stats.pending || 0} Pending Applications
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card-header">
            <span class="stat-card-title">Active Leases</span>
            <div class="stat-card-icon" style="background-color: #fef3c7; color: #92400e;">📄</div>
          </div>
          <div class="stat-card-value">${leaseStats.stats.active || 0}</div>
          <div class="stat-card-footer">
            ${expiringLeases.count || 0} Expiring Soon
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card-header">
            <span class="stat-card-title">Monthly Revenue</span>
            <div class="stat-card-icon" style="background-color: #d1fae5; color: #065f46;">💰</div>
          </div>
          <div class="stat-card-value">$${formatNumber(leaseStats.stats.total_monthly_revenue || 0)}</div>
          <div class="stat-card-footer">
            $${formatNumber(paymentStats.stats.outstanding || 0)} Outstanding
          </div>
        </div>
      </div>

      ${expiringLeases.count > 0 ? `
      <div class="table-container mb-3">
        <div class="table-header">
          <h3 class="table-title">⚠️ Expiring Leases (Next 60 Days)</h3>
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th>Property</th>
              <th>Tenant</th>
              <th>End Date</th>
              <th>Days Left</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${expiringLeases.expiring_leases.map(lease => `
              <tr>
                <td>${lease.property_name}</td>
                <td>${lease.first_name} ${lease.last_name}</td>
                <td>${formatDate(lease.lease_end_date)}</td>
                <td>${getDaysUntil(lease.lease_end_date)} days</td>
                <td>
                  <button class="btn btn-sm btn-primary" onclick="viewLease('${lease.id}')">View</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ` : ''}

      ${overduePayments.count > 0 ? `
      <div class="table-container">
        <div class="table-header">
          <h3 class="table-title">🔴 Overdue Payments</h3>
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th>Property</th>
              <th>Tenant</th>
              <th>Due Date</th>
              <th>Amount</th>
              <th>Days Overdue</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${overduePayments.overdue_payments.map(payment => `
              <tr>
                <td>${payment.property_name}</td>
                <td>${payment.first_name} ${payment.last_name}</td>
                <td>${formatDate(payment.due_date)}</td>
                <td>$${formatNumber(payment.amount_due)}</td>
                <td>${getDaysOverdue(payment.due_date)} days</td>
                <td>
                  <button class="btn btn-sm btn-danger" onclick="recordPayment('${payment.id}')">Record Payment</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ` : ''}
    `;
  })
  .catch(error => {
    console.error('Dashboard error:', error);
    showError('Failed to load dashboard data');
  });
}

// Utility Functions
function setActiveNav(index) {
  document.querySelectorAll('.nav-link').forEach((link, i) => {
    link.classList.toggle('active', i === index);
  });
}

function showAlert(containerId, message, type = 'info') {
  const container = document.getElementById(containerId);
  if (container) {
    container.innerHTML = `
      <div class="alert alert-${type}">
        ${message}
      </div>
    `;
    setTimeout(() => {
      container.innerHTML = '';
    }, 5000);
  }
}

function showError(message) {
  alert(message);
}

function formatDate(dateString) {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatNumber(num) {
  if (!num) return '0';
  return parseFloat(num).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getDaysUntil(dateString) {
  const date = new Date(dateString);
  const today = new Date();
  const diffTime = date - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

function getDaysOverdue(dateString) {
  const date = new Date(dateString);
  const today = new Date();
  const diffTime = today - date;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

function getStatusBadge(status) {
  const badges = {
    'active': 'badge-success',
    'occupied': 'badge-success',
    'paid': 'badge-success',
    'available': 'badge-info',
    'pending': 'badge-warning',
    'late': 'badge-danger',
    'overdue': 'badge-danger',
    'expired': 'badge-secondary',
    'terminated': 'badge-secondary',
    'inactive': 'badge-secondary'
  };
  return badges[status] || 'badge-secondary';
}

// Make functions globally available
window.checkAuth = checkAuth;
window.login = login;
window.logout = logout;
window.loadDashboard = loadDashboard;
window.setActiveNav = setActiveNav;
window.apiRequest = apiRequest;
window.showAlert = showAlert;
window.showError = showError;
window.formatDate = formatDate;
window.formatNumber = formatNumber;
window.getStatusBadge = getStatusBadge;