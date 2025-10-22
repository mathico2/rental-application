// Leases Management

function loadLeases() {
  setActiveNav(3);
  
  apiRequest('/leases')
    .then(data => {
      document.getElementById('main-content').innerHTML = `
        <div class="content-header">
          <h1>Leases</h1>
          ${currentUser.role !== 'viewer' ? `
          <button class="btn btn-primary" onclick="showAddLeaseModal()">
            ➕ Add Lease
          </button>
          ` : ''}
        </div>

        <div class="table-container">
          <div class="table-header">
            <h3 class="table-title">All Leases (${data.count})</h3>
            <div class="table-actions">
              <select class="form-control" style="width: 150px;" onchange="filterLeases(this.value)">
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="expired">Expired</option>
                <option value="terminated">Terminated</option>
              </select>
            </div>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Property</th>
                <th>Tenant</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Monthly Rent</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="leases-tbody">
              ${data.leases.map(lease => `
                <tr>
                  <td><strong>${lease.property_name}</strong><br>
                      <small>${lease.city}, ${lease.state}</small></td>
                  <td>${lease.first_name} ${lease.last_name}<br>
                      <small>${lease.phone}</small></td>
                  <td>${formatDate(lease.lease_start_date)}</td>
                  <td>${formatDate(lease.lease_end_date)}</td>
                  <td>$${formatNumber(lease.monthly_rent)}</td>
                  <td><span class="badge ${getStatusBadge(lease.status)}">${lease.status}</span></td>
                  <td>
                    <button class="btn btn-sm btn-primary" onclick="viewLease('${lease.id}')">View</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    })
    .catch(error => {
      console.error('Load leases error:', error);
      showError('Failed to load leases');
    });
}

function showAddLeaseModal() {
  // First, load properties and tenants for dropdowns
  Promise.all([
    apiRequest('/properties?status=available'),
    apiRequest('/tenants?status=active')
  ])
  .then(([propertiesData, tenantsData]) => {
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title">Create New Lease</h3>
          <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
        </div>
        <div class="modal-body">
          <form id="add-lease-form">
            <div class="form-group">
              <label class="form-label">Property *</label>
              <select class="form-control" name="property_id" required onchange="updateRentAmount(this)">
                <option value="">Select Property</option>
                ${propertiesData.properties.map(p => `
                  <option value="${p.id}" data-rent="${p.rent_amount}" data-deposit="${p.security_deposit}">
                    ${p.property_name} - ${p.address_line1}
                  </option>
                `).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Tenant *</label>
              <select class="form-control" name="tenant_id" required>
                <option value="">Select Tenant</option>
                ${tenantsData.tenants.map(t => `
                  <option value="${t.id}">
                    ${t.first_name} ${t.last_name} - ${t.phone}
                  </option>
                `).join('')}
              </select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Lease Start Date *</label>
                <input type="date" class="form-control" name="lease_start_date" required>
              </div>
              <div class="form-group">
                <label class="form-label">Lease End Date *</label>
                <input type="date" class="form-control" name="lease_end_date" required>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Monthly Rent *</label>
                <input type="number" class="form-control" name="monthly_rent" id="monthly_rent" min="0" step="0.01" required>
              </div>
              <div class="form-group">
                <label class="form-label">Security Deposit *</label>
                <input type="number" class="form-control" name="security_deposit" id="security_deposit" min="0" step="0.01" required>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Rent Due Day</label>
                <input type="number" class="form-control" name="rent_due_day" min="1" max="31" value="1">
              </div>
              <div class="form-group">
                <label class="form-label">Status</label>
                <select class="form-control" name="status">
                  <option value="pending">Pending</option>
                  <option value="active">Active</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Late Fee Amount</label>
                <input type="number" class="form-control" name="late_fee_amount" min="0" step="0.01">
              </div>
              <div class="form-group">
                <label class="form-label">Late Fee Grace Days</label>
                <input type="number" class="form-control" name="late_fee_grace_days" min="0" value="5">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">
                <input type="checkbox" name="auto_renew"> Auto-Renew Lease
              </label>
            </div>
            <div class="form-group">
              <label class="form-label">Lease Terms</label>
              <textarea class="form-control" name="lease_terms" rows="3"></textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Special Conditions</label>
              <textarea class="form-control" name="special_conditions" rows="2"></textarea>
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
          <button class="btn btn-primary" onclick="submitLeaseForm()">Create Lease</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  });
}

function updateRentAmount(select) {
  const option = select.options[select.selectedIndex];
  if (option.value) {
    document.getElementById('monthly_rent').value = option.dataset.rent;
    document.getElementById('security_deposit').value = option.dataset.deposit;
  }
}

function submitLeaseForm() {
  const form = document.getElementById('add-lease-form');
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  
  // Convert checkbox
  data.auto_renew = form.querySelector('[name="auto_renew"]').checked;
  
  // Convert numbers
  ['monthly_rent', 'security_deposit', 'rent_due_day', 'late_fee_amount', 'late_fee_grace_days'].forEach(field => {
    if (data[field]) data[field] = parseFloat(data[field]);
  });

  apiRequest('/leases', {
    method: 'POST',
    body: JSON.stringify(data)
  })
  .then(response => {
    document.querySelector('.modal').remove();
    loadLeases();
    alert('Lease created successfully!');
  })
  .catch(error => {
    console.error('Add lease error:', error);
    alert('Failed to create lease: ' + (error.error || error.message));
  });
}

function viewLease(id) {
  apiRequest(`/leases/${id}`)
    .then(data => {
      const lease = data.lease;
      const modal = document.createElement('div');
      modal.className = 'modal active';
      modal.innerHTML = `
        <div class="modal-content" style="max-width: 800px;">
          <div class="modal-header">
            <h3 class="modal-title">Lease Details</h3>
            <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
          </div>
          <div class="modal-body">
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 20px;">
              <div>
                <h4>Property Information</h4>
                <strong>Property:</strong> ${lease.property_name}<br>
                <strong>Address:</strong> ${lease.address_line1}<br>
                ${lease.city}, ${lease.state}<br>
                <strong>Type:</strong> ${lease.property_type}
              </div>
              <div>
                <h4>Tenant Information</h4>
                <strong>Name:</strong> ${lease.first_name} ${lease.last_name}<br>
                <strong>Email:</strong> ${lease.email || 'N/A'}<br>
                <strong>Phone:</strong> ${lease.phone}
              </div>
            </div>
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 20px;">
              <div>
                <h4>Lease Terms</h4>
                <strong>Start Date:</strong> ${formatDate(lease.lease_start_date)}<br>
                <strong>End Date:</strong> ${formatDate(lease.lease_end_date)}<br>
                <strong>Status:</strong> <span class="badge ${getStatusBadge(lease.status)}">${lease.status}</span><br>
                <strong>Auto-Renew:</strong> ${lease.auto_renew ? 'Yes' : 'No'}
              </div>
              <div>
                <h4>Financial Details</h4>
                <strong>Monthly Rent:</strong> $${formatNumber(lease.monthly_rent)}<br>
                <strong>Security Deposit:</strong> $${formatNumber(lease.security_deposit)}<br>
                <strong>Rent Due Day:</strong> ${lease.rent_due_day} of each month<br>
                <strong>Late Fee:</strong> $${formatNumber(lease.late_fee_amount || 0)} (after ${lease.late_fee_grace_days} days)
              </div>
            </div>
            ${lease.lease_terms ? `<div style="margin-bottom: 20px;"><h4>Lease Terms</h4><p>${lease.lease_terms}</p></div>` : ''}
            ${lease.special_conditions ? `<div><h4>Special Conditions</h4><p>${lease.special_conditions}</p></div>` : ''}
          </div>
          <div class="modal-footer">
            ${currentUser.role !== 'viewer' ? `
            <button class="btn btn-warning" onclick="terminateLease('${lease.id}')">Terminate Lease</button>
            ` : ''}
            <button class="btn btn-primary" onclick="this.closest('.modal').remove()">Close</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    });
}

function terminateLease(id) {
  if (!confirm('Are you sure you want to terminate this lease?')) return;
  
  apiRequest(`/leases/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ status: 'terminated' })
  })
  .then(() => {
    document.querySelector('.modal').remove();
    loadLeases();
    alert('Lease terminated successfully!');
  })
  .catch(error => {
    alert('Failed to terminate lease: ' + error.message);
  });
}

function filterLeases(status) {
  if (!status) {
    loadLeases();
    return;
  }
  
  apiRequest(`/leases?status=${status}`)
    .then(data => {
      const tbody = document.getElementById('leases-tbody');
      tbody.innerHTML = data.leases.map(lease => `
        <tr>
          <td><strong>${lease.property_name}</strong><br>
              <small>${lease.city}, ${lease.state}</small></td>
          <td>${lease.first_name} ${lease.last_name}<br>
              <small>${lease.phone}</small></td>
          <td>${formatDate(lease.lease_start_date)}</td>
          <td>${formatDate(lease.lease_end_date)}</td>
          <td>$${formatNumber(lease.monthly_rent)}</td>
          <td><span class="badge ${getStatusBadge(lease.status)}">${lease.status}</span></td>
          <td>
            <button class="btn btn-sm btn-primary" onclick="viewLease('${lease.id}')">View</button>
          </td>
        </tr>
      `).join('');
    });
}

window.loadLeases = loadLeases;
window.showAddLeaseModal = showAddLeaseModal;
window.updateRentAmount = updateRentAmount;
window.submitLeaseForm = submitLeaseForm;
window.viewLease = viewLease;
window.terminateLease = terminateLease;
window.filterLeases = filterLeases;