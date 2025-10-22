// Payments Management

function loadPayments() {
  setActiveNav(4);
  
  apiRequest('/payments')
    .then(data => {
      document.getElementById('main-content').innerHTML = `
        <div class="content-header">
          <h1>Payments</h1>
          ${currentUser.role !== 'viewer' ? `
          <button class="btn btn-primary" onclick="showAddPaymentModal()">
            ➕ Add Payment
          </button>
          ` : ''}
        </div>

        <div class="table-container">
          <div class="table-header">
            <h3 class="table-title">All Payments (${data.count})</h3>
            <div class="table-actions">
              <select class="form-control" style="width: 150px;" onchange="filterPayments(this.value)">
                <option value="">All Status</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="late">Late</option>
                <option value="partial">Partial</option>
              </select>
            </div>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Property</th>
                <th>Tenant</th>
                <th>Due Date</th>
                <th>Amount Due</th>
                <th>Amount Paid</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="payments-tbody">
              ${data.payments.map(payment => `
                <tr>
                  <td><strong>${payment.property_name}</strong></td>
                  <td>${payment.first_name} ${payment.last_name}<br>
                      <small>${payment.phone}</small></td>
                  <td>${formatDate(payment.due_date)}</td>
                  <td>$${formatNumber(payment.amount_due)}</td>
                  <td>$${formatNumber(payment.amount_paid)}</td>
                  <td><span class="badge ${getStatusBadge(payment.status)}">${payment.status}</span></td>
                  <td>
                    <button class="btn btn-sm btn-primary" onclick="viewPayment('${payment.id}')">View</button>
                    ${currentUser.role !== 'viewer' && payment.status !== 'paid' ? `
                    <button class="btn btn-sm btn-success" onclick="recordPayment('${payment.id}')">Record</button>
                    ` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    })
    .catch(error => {
      console.error('Load payments error:', error);
      showError('Failed to load payments');
    });
}

function showAddPaymentModal() {
  // Load active leases for dropdown
  apiRequest('/leases?status=active')
    .then(data => {
      const modal = document.createElement('div');
      modal.className = 'modal active';
      modal.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="modal-title">Add Payment Record</h3>
            <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
          </div>
          <div class="modal-body">
            <form id="add-payment-form">
              <div class="form-group">
                <label class="form-label">Lease *</label>
                <select class="form-control" name="lease_id" required onchange="updatePaymentAmount(this)">
                  <option value="">Select Lease</option>
                  ${data.leases.map(lease => `
                    <option value="${lease.id}" data-rent="${lease.monthly_rent}">
                      ${lease.property_name} - ${lease.first_name} ${lease.last_name}
                    </option>
                  `).join('')}
                </select>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Due Date *</label>
                  <input type="date" class="form-control" name="due_date" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Payment Date</label>
                  <input type="date" class="form-control" name="payment_date">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Amount Due *</label>
                  <input type="number" class="form-control" name="amount_due" id="amount_due" min="0" step="0.01" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Amount Paid</label>
                  <input type="number" class="form-control" name="amount_paid" min="0" step="0.01" value="0">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Late Fee</label>
                  <input type="number" class="form-control" name="late_fee" min="0" step="0.01" value="0">
                </div>
                <div class="form-group">
                  <label class="form-label">Payment Method</label>
                  <select class="form-control" name="payment_method">
                    <option value="">Not Specified</option>
                    <option value="cash">Cash</option>
                    <option value="check">Check</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="credit_card">Credit Card</option>
                    <option value="online">Online</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Status</label>
                <select class="form-control" name="status">
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="late">Late</option>
                  <option value="partial">Partial</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Transaction ID</label>
                <input type="text" class="form-control" name="transaction_id">
              </div>
              <div class="form-group">
                <label class="form-label">Notes</label>
                <textarea class="form-control" name="notes"></textarea>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
            <button class="btn btn-primary" onclick="submitPaymentForm()">Add Payment</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    });
}

function updatePaymentAmount(select) {
  const option = select.options[select.selectedIndex];
  if (option.value) {
    document.getElementById('amount_due').value = option.dataset.rent;
  }
}

function submitPaymentForm() {
  const form = document.getElementById('add-payment-form');
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  
  // Convert numbers
  ['amount_due', 'amount_paid', 'late_fee'].forEach(field => {
    if (data[field]) data[field] = parseFloat(data[field]);
  });

  apiRequest('/payments', {
    method: 'POST',
    body: JSON.stringify(data)
  })
  .then(response => {
    document.querySelector('.modal').remove();
    loadPayments();
    alert('Payment record added successfully!');
  })
  .catch(error => {
    console.error('Add payment error:', error);
    alert('Failed to add payment: ' + (error.error || error.message));
  });
}

function viewPayment(id) {
  apiRequest(`/payments/${id}`)
    .then(data => {
      const payment = data.payment;
      const modal = document.createElement('div');
      modal.className = 'modal active';
      modal.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="modal-title">Payment Details</h3>
            <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
          </div>
          <div class="modal-body">
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px;">
              <div>
                <h4>Property & Tenant</h4>
                <strong>Property:</strong> ${payment.property_name}<br>
                <strong>Address:</strong> ${payment.address_line1}<br>
                <strong>Tenant:</strong> ${payment.first_name} ${payment.last_name}<br>
                <strong>Phone:</strong> ${payment.phone}
              </div>
              <div>
                <h4>Payment Information</h4>
                <strong>Due Date:</strong> ${formatDate(payment.due_date)}<br>
                <strong>Payment Date:</strong> ${payment.payment_date ? formatDate(payment.payment_date) : 'Not Paid'}<br>
                <strong>Status:</strong> <span class="badge ${getStatusBadge(payment.status)}">${payment.status}</span><br>
                <strong>Method:</strong> ${payment.payment_method || 'N/A'}
              </div>
            </div>
            <div style="margin-top: 20px; padding: 15px; background-color: #f9fafb; border-radius: 6px;">
              <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px;">
                <div>
                  <strong>Amount Due:</strong><br>
                  <span style="font-size: 1.5rem; color: #1f2937;">$${formatNumber(payment.amount_due)}</span>
                </div>
                <div>
                  <strong>Amount Paid:</strong><br>
                  <span style="font-size: 1.5rem; color: #10b981;">$${formatNumber(payment.amount_paid)}</span>
                </div>
                <div>
                  <strong>Balance:</strong><br>
                  <span style="font-size: 1.5rem; color: #ef4444;">$${formatNumber(payment.amount_due - payment.amount_paid)}</span>
                </div>
              </div>
              ${payment.late_fee > 0 ? `<div style="margin-top: 10px;"><strong>Late Fee:</strong> $${formatNumber(payment.late_fee)}</div>` : ''}
            </div>
            ${payment.transaction_id ? `<div style="margin-top: 15px;"><strong>Transaction ID:</strong> ${payment.transaction_id}</div>` : ''}
            ${payment.notes ? `<div style="margin-top: 15px;"><strong>Notes:</strong><br>${payment.notes}</div>` : ''}
          </div>
          <div class="modal-footer">
            ${currentUser.role !== 'viewer' && payment.status !== 'paid' ? `
            <button class="btn btn-success" onclick="recordPaymentFromView('${payment.id}')">Record Payment</button>
            ` : ''}
            <button class="btn btn-primary" onclick="this.closest('.modal').remove()">Close</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    });
}

function recordPayment(id) {
  apiRequest(`/payments/${id}`)
    .then(data => {
      const payment = data.payment;
      const balance = payment.amount_due - payment.amount_paid;
      
      const modal = document.createElement('div');
      modal.className = 'modal active';
      modal.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="modal-title">Record Payment</h3>
            <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
          </div>
          <div class="modal-body">
            <div class="alert alert-info">
              <strong>Property:</strong> ${payment.property_name}<br>
              <strong>Tenant:</strong> ${payment.first_name} ${payment.last_name}<br>
              <strong>Balance Due:</strong> $${formatNumber(balance)}
            </div>
            <form id="record-payment-form">
              <div class="form-group">
                <label class="form-label">Payment Amount *</label>
                <input type="number" class="form-control" name="amount_paid" min="0" step="0.01" value="${balance}" required>
              </div>
              <div class="form-group">
                <label class="form-label">Payment Method *</label>
                <select class="form-control" name="payment_method" required>
                  <option value="cash">Cash</option>
                  <option value="check">Check</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="credit_card">Credit Card</option>
                  <option value="online">Online</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Transaction ID</label>
                <input type="text" class="form-control" name="transaction_id">
              </div>
              <div class="form-group">
                <label class="form-label">Notes</label>
                <textarea class="form-control" name="notes"></textarea>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
            <button class="btn btn-success" onclick="submitRecordPayment('${id}')">Record Payment</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    });
}

function recordPaymentFromView(id) {
  document.querySelector('.modal').remove();
  recordPayment(id);
}

function submitRecordPayment(paymentId) {
  const form = document.getElementById('record-payment-form');
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  
  data.amount_paid = parseFloat(data.amount_paid);

  apiRequest(`/payments/${paymentId}/record`, {
    method: 'POST',
    body: JSON.stringify(data)
  })
  .then(response => {
    document.querySelector('.modal').remove();
    loadPayments();
    alert('Payment recorded successfully!');
  })
  .catch(error => {
    console.error('Record payment error:', error);
    alert('Failed to record payment: ' + (error.error || error.message));
  });
}

function filterPayments(status) {
  if (!status) {
    loadPayments();
    return;
  }
  
  apiRequest(`/payments?status=${status}`)
    .then(data => {
      const tbody = document.getElementById('payments-tbody');
      tbody.innerHTML = data.payments.map(payment => `
        <tr>
          <td><strong>${payment.property_name}</strong></td>
          <td>${payment.first_name} ${payment.last_name}<br>
              <small>${payment.phone}</small></td>
          <td>${formatDate(payment.due_date)}</td>
          <td>$${formatNumber(payment.amount_due)}</td>
          <td>$${formatNumber(payment.amount_paid)}</td>
          <td><span class="badge ${getStatusBadge(payment.status)}">${payment.status}</span></td>
          <td>
            <button class="btn btn-sm btn-primary" onclick="viewPayment('${payment.id}')">View</button>
            ${currentUser.role !== 'viewer' && payment.status !== 'paid' ? `
            <button class="btn btn-sm btn-success" onclick="recordPayment('${payment.id}')">Record</button>
            ` : ''}
          </td>
        </tr>
      `).join('');
    });
}

window.loadPayments = loadPayments;
window.showAddPaymentModal = showAddPaymentModal;
window.updatePaymentAmount = updatePaymentAmount;
window.submitPaymentForm = submitPaymentForm;
window.viewPayment = viewPayment;
window.recordPayment = recordPayment;
window.recordPaymentFromView = recordPaymentFromView;
window.submitRecordPayment = submitRecordPayment;
window.filterPayments = filterPayments;