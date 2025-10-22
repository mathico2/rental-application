// Maintenance Management

function loadMaintenance() {
  setActiveNav(5);
  
  apiRequest('/maintenance')
    .then(data => {
      document.getElementById('main-content').innerHTML = `
        <div class="content-header">
          <h1>Maintenance Requests</h1>
          ${currentUser.role !== 'viewer' ? `
          <button class="btn btn-primary" onclick="showAddMaintenanceModal()">
            ➕ Add Request
          </button>
          ` : ''}
        </div>

        <div class="table-container">
          <div class="table-header">
            <h3 class="table-title">All Maintenance Requests (${data.count})</h3>
            <div class="table-actions">
              <select class="form-control" style="width: 150px; margin-right: 10px;" onchange="filterMaintenanceByStatus(this.value)">
                <option value="">All Status</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <select class="form-control" style="width: 150px;" onchange="filterMaintenanceByPriority(this.value)">
                <option value="">All Priority</option>
                <option value="emergency">Emergency</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Property</th>
                <th>Title</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Reported</th>
                <th>Assigned To</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="maintenance-tbody">
              ${data.maintenance_requests.map(request => `
                <tr>
                  <td><strong>${request.property_name}</strong><br>
                      <small>${request.city}, ${request.state}</small></td>
                  <td>${request.title}</td>
                  <td><span class="badge ${getPriorityBadge(request.priority)}">${request.priority}</span></td>
                  <td><span class="badge ${getStatusBadge(request.status)}">${request.status}</span></td>
                  <td>${formatDate(request.reported_date)}</td>
                  <td>${request.assigned_to || 'Unassigned'}</td>
                  <td>
                    <button class="btn btn-sm btn-primary" onclick="viewMaintenance('${request.id}')">View</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    })
    .catch(error => {
      console.error('Load maintenance error:', error);
      showError('Failed to load maintenance requests');
    });
}

function getPriorityBadge(priority) {
  const badges = {
    'emergency': 'badge-danger',
    'high': 'badge-warning',
    'medium': 'badge-info',
    'low': 'badge-secondary'
  };
  return badges[priority] || 'badge-secondary';
}

function showAddMaintenanceModal() {
  apiRequest('/properties')
    .then(data => {
      const modal = document.createElement('div');
      modal.className = 'modal active';
      modal.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="modal-title">Create Maintenance Request</h3>
            <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
          </div>
          <div class="modal-body">
            <form id="add-maintenance-form">
              <div class="form-group">
                <label class="form-label">Property *</label>
                <select class="form-control" name="property_id" required>
                  <option value="">Select Property</option>
                  ${data.properties.map(p => `
                    <option value="${p.id}">
                      ${p.property_name} - ${p.address_line1}
                    </option>
                  `).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Title *</label>
                <input type="text" class="form-control" name="title" required>
              </div>
              <div class="form-group">
                <label class="form-label">Description *</label>
                <textarea class="form-control" name="description" rows="4" required></textarea>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Priority *</label>
                  <select class="form-control" name="priority" required>
                    <option value="low">Low</option>
                    <option value="medium" selected>Medium</option>
                    <option value="high">High</option>
                    <option value="emergency">Emergency</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Status</label>
                  <select class="form-control" name="status">
                    <option value="open" selected>Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Scheduled Date</label>
                  <input type="datetime-local" class="form-control" name="scheduled_date">
                </div>
                <div class="form-group">
                  <label class="form-label">Estimated Cost</label>
                  <input type="number" class="form-control" name="estimated_cost" min="0" step="0.01">
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Assigned To</label>
                <input type="text" class="form-control" name="assigned_to" placeholder="Contractor or company name">
              </div>
              <div class="form-group">
                <label class="form-label">Notes</label>
                <textarea class="form-control" name="notes" rows="2"></textarea>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
            <button class="btn btn-primary" onclick="submitMaintenanceForm()">Create Request</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    });
}

function submitMaintenanceForm() {
  const form = document.getElementById('add-maintenance-form');
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  
  // Convert numbers
  if (data.estimated_cost) data.estimated_cost = parseFloat(data.estimated_cost);

  apiRequest('/maintenance', {
    method: 'POST',
    body: JSON.stringify(data)
  })
  .then(response => {
    document.querySelector('.modal').remove();
    loadMaintenance();
    alert('Maintenance request created successfully!');
  })
  .catch(error => {
    console.error('Add maintenance error:', error);
    alert('Failed to create maintenance request: ' + (error.error || error.message));
  });
}

function viewMaintenance(id) {
  apiRequest(`/maintenance/${id}`)
    .then(data => {
      const request = data.maintenance_request;
      const modal = document.createElement('div');
      modal.className = 'modal active';
      modal.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="modal-title">Maintenance Request Details</h3>
            <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
          </div>
          <div class="modal-body">
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 20px;">
              <div>
                <h4>Property Information</h4>
                <strong>Property:</strong> ${request.property_name}<br>
                <strong>Address:</strong> ${request.address_line1}<br>
                ${request.city}, ${request.state}
                ${request.first_name ? `<br><br><strong>Reported By:</strong> ${request.first_name} ${request.last_name}<br><strong>Phone:</strong> ${request.phone}` : ''}
              </div>
              <div>
                <h4>Request Details</h4>
                <strong>Priority:</strong> <span class="badge ${getPriorityBadge(request.priority)}">${request.priority}</span><br>
                <strong>Status:</strong> <span class="badge ${getStatusBadge(request.status)}">${request.status}</span><br>
                <strong>Reported:</strong> ${formatDate(request.reported_date)}<br>
                ${request.scheduled_date ? `<strong>Scheduled:</strong> ${formatDate(request.scheduled_date)}<br>` : ''}
                ${request.completed_date ? `<strong>Completed:</strong> ${formatDate(request.completed_date)}<br>` : ''}
              </div>
            </div>
            <div style="margin-bottom: 20px;">
              <h4>${request.title}</h4>
              <p>${request.description}</p>
            </div>
            ${request.assigned_to ? `
            <div style="margin-bottom: 20px;">
              <strong>Assigned To:</strong> ${request.assigned_to}
            </div>
            ` : ''}
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 20px;">
              ${request.estimated_cost ? `
              <div>
                <strong>Estimated Cost:</strong> $${formatNumber(request.estimated_cost)}
              </div>
              ` : ''}
              ${request.actual_cost ? `
              <div>
                <strong>Actual Cost:</strong> $${formatNumber(request.actual_cost)}
              </div>
              ` : ''}
            </div>
            ${request.notes ? `<div><strong>Notes:</strong><br>${request.notes}</div>` : ''}
          </div>
          <div class="modal-footer">
            ${currentUser.role !== 'viewer' ? `
            <button class="btn btn-secondary" onclick="updateMaintenanceStatus('${request.id}')">Update Status</button>
            ` : ''}
            <button class="btn btn-primary" onclick="this.closest('.modal').remove()">Close</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    });
}

function updateMaintenanceStatus(id) {
  apiRequest(`/maintenance/${id}`)
    .then(data => {
      const request = data.maintenance_request;
      const modal = document.createElement('div');
      modal.className = 'modal active';
      modal.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="modal-title">Update Maintenance Request</h3>
            <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
          </div>
          <div class="modal-body">
            <form id="update-maintenance-form">
              <div class="form-group">
                <label class="form-label">Status</label>
                <select class="form-control" name="status">
                  <option value="open" ${request.status === 'open' ? 'selected' : ''}>Open</option>
                  <option value="in_progress" ${request.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                  <option value="completed" ${request.status === 'completed' ? 'selected' : ''}>Completed</option>
                  <option value="cancelled" ${request.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Priority</label>
                <select class="form-control" name="priority">
                  <option value="low" ${request.priority === 'low' ? 'selected' : ''}>Low</option>
                  <option value="medium" ${request.priority === 'medium' ? 'selected' : ''}>Medium</option>
                  <option value="high" ${request.priority === 'high' ? 'selected' : ''}>High</option>
                  <option value="emergency" ${request.priority === 'emergency' ? 'selected' : ''}>Emergency</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Scheduled Date</label>
                <input type="datetime-local" class="form-control" name="scheduled_date" value="${request.scheduled_date || ''}">
              </div>
              <div class="form-group">
                <label class="form-label">Completed Date</label>
                <input type="datetime-local" class="form-control" name="completed_date" value="${request.completed_date || ''}">
              </div>
              <div class="form-group">
                <label class="form-label">Actual Cost</label>
                <input type="number" class="form-control" name="actual_cost" value="${request.actual_cost || ''}" min="0" step="0.01">
              </div>
              <div class="form-group">
                <label class="form-label">Assigned To</label>
                <input type="text" class="form-control" name="assigned_to" value="${request.assigned_to || ''}">
              </div>
              <div class="form-group">
                <label class="form-label">Notes</label>
                <textarea class="form-control" name="notes">${request.notes || ''}</textarea>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
            <button class="btn btn-primary" onclick="submitUpdateMaintenance('${id}')">Update</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    });
}

function submitUpdateMaintenance(id) {
  const form = document.getElementById('update-maintenance-form');
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  
  if (data.actual_cost) data.actual_cost = parseFloat(data.actual_cost);

  apiRequest(`/maintenance/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  })
  .then(response => {
    document.querySelector('.modal').remove();
    loadMaintenance();
    alert('Maintenance request updated successfully!');
  })
  .catch(error => {
    console.error('Update maintenance error:', error);
    alert('Failed to update maintenance request: ' + (error.error || error.message));
  });
}

function filterMaintenanceByStatus(status) {
  if (!status) {
    loadMaintenance();
    return;
  }
  
  apiRequest(`/maintenance?status=${status}`)
    .then(data => {
      updateMaintenanceTable(data.maintenance_requests);
    });
}

function filterMaintenanceByPriority(priority) {
  if (!priority) {
    loadMaintenance();
    return;
  }
  
  apiRequest(`/maintenance?priority=${priority}`)
    .then(data => {
      updateMaintenanceTable(data.maintenance_requests);
    });
}

function updateMaintenanceTable(requests) {
  const tbody = document.getElementById('maintenance-tbody');
  tbody.innerHTML = requests.map(request => `
    <tr>
      <td><strong>${request.property_name}</strong><br>
          <small>${request.city}, ${request.state}</small></td>
      <td>${request.title}</td>
      <td><span class="badge ${getPriorityBadge(request.priority)}">${request.priority}</span></td>
      <td><span class="badge ${getStatusBadge(request.status)}">${request.status}</span></td>
      <td>${formatDate(request.reported_date)}</td>
      <td>${request.assigned_to || 'Unassigned'}</td>
      <td>
        <button class="btn btn-sm btn-primary" onclick="viewMaintenance('${request.id}')">View</button>
      </td>
    </tr>
  `).join('');
}

window.loadMaintenance = loadMaintenance;
window.showAddMaintenanceModal = showAddMaintenanceModal;
window.submitMaintenanceForm = submitMaintenanceForm;
window.viewMaintenance = viewMaintenance;
window.updateMaintenanceStatus = updateMaintenanceStatus;
window.submitUpdateMaintenance = submitUpdateMaintenance;
window.filterMaintenanceByStatus = filterMaintenanceByStatus;
window.filterMaintenanceByPriority = filterMaintenanceByPriority;