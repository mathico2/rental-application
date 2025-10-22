// Tenants Management

function loadTenants() {
  setActiveNav(2);
  
  apiRequest('/tenants')
    .then(data => {
      document.getElementById('main-content').innerHTML = `
        <div class="content-header">
          <h1>Tenants</h1>
          ${currentUser.role !== 'viewer' ? `
          <button class="btn btn-primary" onclick="showAddTenantModal()">
            ➕ Add Tenant
          </button>
          ` : ''}
        </div>

        <div class="table-container">
          <div class="table-header">
            <h3 class="table-title">All Tenants (${data.count})</h3>
            <div class="table-actions">
              <input type="text" class="search-box" placeholder="Search tenants..." 
                     onkeyup="searchTenants(this.value)">
              <select class="form-control" style="width: 150px;" onchange="filterTenants(this.value)">
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          <table class="data-table" id="tenants-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Monthly Income</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${data.tenants.map(tenant => `
                <tr>
                  <td><strong>${tenant.first_name} ${tenant.last_name}</strong></td>
                  <td>${tenant.email || 'N/A'}</td>
                  <td>${tenant.phone}</td>
                  <td><span class="badge ${getStatusBadge(tenant.status)}">${tenant.status}</span></td>
                  <td>${tenant.monthly_income ? '$' + formatNumber(tenant.monthly_income) : 'N/A'}</td>
                  <td>
                    <button class="btn btn-sm btn-primary" onclick="viewTenant('${tenant.id}')">View</button>
                    ${currentUser.role === 'admin' ? `
                    <button class="btn btn-sm btn-secondary" onclick="editTenant('${tenant.id}')">Edit</button>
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
      console.error('Load tenants error:', error);
      showError('Failed to load tenants');
    });
}

function showAddTenantModal() {
  const modal = document.createElement('div');
  modal.className = 'modal active';
  modal.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title">Add New Tenant</h3>
        <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
      </div>
      <div class="modal-body">
        <form id="add-tenant-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">First Name *</label>
              <input type="text" class="form-control" name="first_name" required>
            </div>
            <div class="form-group">
              <label class="form-label">Last Name *</label>
              <input type="text" class="form-control" name="last_name" required>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Email</label>
              <input type="email" class="form-control" name="email">
            </div>
            <div class="form-group">
              <label class="form-label">Phone *</label>
              <input type="tel" class="form-control" name="phone" required>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Alternate Phone</label>
              <input type="tel" class="form-control" name="alternate_phone">
            </div>
            <div class="form-group">
              <label class="form-label">Date of Birth</label>
              <input type="date" class="form-control" name="date_of_birth">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">SSN Last 4</label>
              <input type="text" class="form-control" name="ssn_last4" maxlength="4" pattern="[0-9]{4}">
            </div>
            <div class="form-group">
              <label class="form-label">Monthly Income</label>
              <input type="number" class="form-control" name="monthly_income" min="0" step="0.01">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Emergency Contact Name</label>
              <input type="text" class="form-control" name="emergency_contact_name">
            </div>
            <div class="form-group">
              <label class="form-label">Emergency Contact Phone</label>
              <input type="tel" class="form-control" name="emergency_contact_phone">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Employer</label>
              <input type="text" class="form-control" name="employer">
            </div>
            <div class="form-group">
              <label class="form-label">Employer Phone</label>
              <input type="tel" class="form-control" name="employer_phone">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select class="form-control" name="status">
              <option value="pending">Pending</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Notes</label>
            <textarea class="form-control" name="notes"></textarea>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
        <button class="btn btn-primary" onclick="submitTenantForm()">Add Tenant</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

function submitTenantForm() {
  const form = document.getElementById('add-tenant-form');
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  
  // Convert numbers
  if (data.monthly_income) data.monthly_income = parseFloat(data.monthly_income);

  apiRequest('/tenants', {
    method: 'POST',
    body: JSON.stringify(data)
  })
  .then(response => {
    document.querySelector('.modal').remove();
    loadTenants();
    alert('Tenant added successfully!');
  })
  .catch(error => {
    console.error('Add tenant error:', error);
    alert('Failed to add tenant: ' + error.message);
  });
}

function viewTenant(id) {
  apiRequest(`/tenants/${id}/details`)
    .then(data => {
      const tenant = data.tenant;
      const modal = document.createElement('div');
      modal.className = 'modal active';
      modal.innerHTML = `
        <div class="modal-content" style="max-width: 800px;">
          <div class="modal-header">
            <h3 class="modal-title">${tenant.first_name} ${tenant.last_name}</h3>
            <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
          </div>
          <div class="modal-body">
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 20px;">
              <div>
                <h4>Contact Information</h4>
                <strong>Email:</strong> ${tenant.email || 'N/A'}<br>
                <strong>Phone:</strong> ${tenant.phone}<br>
                <strong>Alt Phone:</strong> ${tenant.alternate_phone || 'N/A'}<br>
                <strong>DOB:</strong> ${tenant.date_of_birth ? formatDate(tenant.date_of_birth) : 'N/A'}<br>
                <strong>Status:</strong> <span class="badge ${getStatusBadge(tenant.status)}">${tenant.status}</span>
              </div>
              <div>
                <h4>Employment</h4>
                <strong>Employer:</strong> ${tenant.employer || 'N/A'}<br>
                <strong>Employer Phone:</strong> ${tenant.employer_phone || 'N/A'}<br>
                <strong>Monthly Income:</strong> ${tenant.monthly_income ? '$' + formatNumber(tenant.monthly_income) : 'N/A'}
              </div>
            </div>
            <div style="margin-bottom: 20px;">
              <h4>Emergency Contact</h4>
              <strong>Name:</strong> ${tenant.emergency_contact_name || 'N/A'}<br>
              <strong>Phone:</strong> ${tenant.emergency_contact_phone || 'N/A'}
            </div>
            ${tenant.notes ? `<div><h4>Notes</h4>${tenant.notes}</div>` : ''}
            
            ${data.leases && data.leases.length > 0 ? `
            <div style="margin-top: 20px;">
              <h4>Lease History</h4>
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Property</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Rent</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${data.leases.map(lease => `
                    <tr>
                      <td>${lease.property_name}</td>
                      <td>${formatDate(lease.lease_start_date)}</td>
                      <td>${formatDate(lease.lease_end_date)}</td>
                      <td>$${formatNumber(lease.monthly_rent)}</td>
                      <td><span class="badge ${getStatusBadge(lease.status)}">${lease.status}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
            ` : ''}
          </div>
          <div class="modal-footer">
            ${currentUser.role === 'admin' ? `
            <button class="btn btn-secondary" onclick="editTenant('${tenant.id}')">Edit Tenant</button>
            ` : ''}
            <button class="btn btn-primary" onclick="this.closest('.modal').remove()">Close</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    });
}

function editTenant(id) {
  if (currentUser.role !== 'admin') {
    alert('Only administrators can edit tenant information');
    return;
  }

  apiRequest(`/tenants/${id}`)
    .then(data => {
      const tenant = data.tenant;
      const modal = document.createElement('div');
      modal.className = 'modal active';
      modal.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="modal-title">Edit Tenant - ${tenant.first_name} ${tenant.last_name}</h3>
            <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
          </div>
          <div class="modal-body">
            <div class="alert alert-info">
              ⚠️ Admin Privilege: You can edit all tenant information. Changes will be logged in the audit trail.
            </div>
            <form id="edit-tenant-form">
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">First Name *</label>
                  <input type="text" class="form-control" name="first_name" value="${tenant.first_name}" required>
                </div>
                <div class="form-group">
                  <label class="form-label">Last Name *</label>
                  <input type="text" class="form-control" name="last_name" value="${tenant.last_name}" required>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Email</label>
                  <input type="email" class="form-control" name="email" value="${tenant.email || ''}">
                </div>
                <div class="form-group">
                  <label class="form-label">Phone *</label>
                  <input type="tel" class="form-control" name="phone" value="${tenant.phone}" required>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Alternate Phone</label>
                  <input type="tel" class="form-control" name="alternate_phone" value="${tenant.alternate_phone || ''}">
                </div>
                <div class="form-group">
                  <label class="form-label">Date of Birth</label>
                  <input type="date" class="form-control" name="date_of_birth" value="${tenant.date_of_birth || ''}">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">SSN Last 4</label>
                  <input type="text" class="form-control" name="ssn_last4" value="${tenant.ssn_last4 || ''}" maxlength="4">
                </div>
                <div class="form-group">
                  <label class="form-label">Monthly Income</label>
                  <input type="number" class="form-control" name="monthly_income" value="${tenant.monthly_income || ''}" min="0" step="0.01">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Emergency Contact Name</label>
                  <input type="text" class="form-control" name="emergency_contact_name" value="${tenant.emergency_contact_name || ''}">
                </div>
                <div class="form-group">
                  <label class="form-label">Emergency Contact Phone</label>
                  <input type="tel" class="form-control" name="emergency_contact_phone" value="${tenant.emergency_contact_phone || ''}">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Employer</label>
                  <input type="text" class="form-control" name="employer" value="${tenant.employer || ''}">
                </div>
                <div class="form-group">
                  <label class="form-label">Employer Phone</label>
                  <input type="tel" class="form-control" name="employer_phone" value="${tenant.employer_phone || ''}">
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Status</label>
                <select class="form-control" name="status">
                  <option value="pending" ${tenant.status === 'pending' ? 'selected' : ''}>Pending</option>
                  <option value="active" ${tenant.status === 'active' ? 'selected' : ''}>Active</option>
                  <option value="inactive" ${tenant.status === 'inactive' ? 'selected' : ''}>Inactive</option>
                  <option value="evicted" ${tenant.status === 'evicted' ? 'selected' : ''}>Evicted</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Notes</label>
                <textarea class="form-control" name="notes">${tenant.notes || ''}</textarea>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
            <button class="btn btn-primary" onclick="submitEditTenantForm('${tenant.id}')">Save Changes</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    });
}

function submitEditTenantForm(tenantId) {
  const form = document.getElementById('edit-tenant-form');
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  
  // Convert numbers
  if (data.monthly_income) data.monthly_income = parseFloat(data.monthly_income);

  apiRequest(`/tenants/${tenantId}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  })
  .then(response => {
    document.querySelector('.modal').remove();
    loadTenants();
    alert('Tenant updated successfully! Changes have been logged in the audit trail.');
  })
  .catch(error => {
    console.error('Update tenant error:', error);
    alert('Failed to update tenant: ' + error.message);
  });
}

function searchTenants(query) {
  const table = document.getElementById('tenants-table');
  const rows = table.getElementsByTagName('tbody')[0].getElementsByTagName('tr');
  
  for (let row of rows) {
    const text = row.textContent.toLowerCase();
    row.style.display = text.includes(query.toLowerCase()) ? '' : 'none';
  }
}

function filterTenants(status) {
  if (!status) {
    loadTenants();
    return;
  }
  
  apiRequest(`/tenants?status=${status}`)
    .then(data => {
      const tbody = document.querySelector('#tenants-table tbody');
      tbody.innerHTML = data.tenants.map(tenant => `
        <tr>
          <td><strong>${tenant.first_name} ${tenant.last_name}</strong></td>
          <td>${tenant.email || 'N/A'}</td>
          <td>${tenant.phone}</td>
          <td><span class="badge ${getStatusBadge(tenant.status)}">${tenant.status}</span></td>
          <td>${tenant.monthly_income ? '$' + formatNumber(tenant.monthly_income) : 'N/A'}</td>
          <td>
            <button class="btn btn-sm btn-primary" onclick="viewTenant('${tenant.id}')">View</button>
            ${currentUser.role === 'admin' ? `
            <button class="btn btn-sm btn-secondary" onclick="editTenant('${tenant.id}')">Edit</button>
            ` : ''}
          </td>
        </tr>
      `).join('');
    });
}

window.loadTenants = loadTenants;
window.showAddTenantModal = showAddTenantModal;
window.submitTenantForm = submitTenantForm;
window.viewTenant = viewTenant;
window.editTenant = editTenant;
window.submitEditTenantForm = submitEditTenantForm;
window.searchTenants = searchTenants;
window.filterTenants = filterTenants;