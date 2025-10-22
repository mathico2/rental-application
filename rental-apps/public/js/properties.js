// Properties Management

function loadProperties() {
  setActiveNav(1);
  
  apiRequest('/properties')
    .then(data => {
      document.getElementById('main-content').innerHTML = `
        <div class="content-header">
          <h1>Properties</h1>
          ${currentUser.role !== 'viewer' ? `
          <button class="btn btn-primary" onclick="showAddPropertyModal()">
            ➕ Add Property
          </button>
          ` : ''}
        </div>

        <div class="table-container">
          <div class="table-header">
            <h3 class="table-title">All Properties (${data.count})</h3>
            <div class="table-actions">
              <input type="text" class="search-box" placeholder="Search properties..." 
                     onkeyup="searchProperties(this.value)">
              <select class="form-control" style="width: 150px;" onchange="filterProperties(this.value)">
                <option value="">All Status</option>
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>
          </div>
          <table class="data-table" id="properties-table">
            <thead>
              <tr>
                <th>Property Name</th>
                <th>Type</th>
                <th>Address</th>
                <th>Rent</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${data.properties.map(property => `
                <tr>
                  <td><strong>${property.property_name}</strong></td>
                  <td>${property.property_type}</td>
                  <td>${property.address_line1}, ${property.city}, ${property.state}</td>
                  <td>$${formatNumber(property.rent_amount)}/mo</td>
                  <td><span class="badge ${getStatusBadge(property.status)}">${property.status}</span></td>
                  <td>
                    <button class="btn btn-sm btn-primary" onclick="viewProperty('${property.id}')">View</button>
                    ${currentUser.role !== 'viewer' ? `
                    <button class="btn btn-sm btn-secondary" onclick="editProperty('${property.id}')">Edit</button>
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
      console.error('Load properties error:', error);
      showError('Failed to load properties');
    });
}

function showAddPropertyModal() {
  const modal = document.createElement('div');
  modal.className = 'modal active';
  modal.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title">Add New Property</h3>
        <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
      </div>
      <div class="modal-body">
        <form id="add-property-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Property Name *</label>
              <input type="text" class="form-control" name="property_name" required>
            </div>
            <div class="form-group">
              <label class="form-label">Property Type *</label>
              <select class="form-control" name="property_type" required>
                <option value="apartment">Apartment</option>
                <option value="house">House</option>
                <option value="condo">Condo</option>
                <option value="townhouse">Townhouse</option>
                <option value="commercial">Commercial</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Address Line 1 *</label>
            <input type="text" class="form-control" name="address_line1" required>
          </div>
          <div class="form-group">
            <label class="form-label">Address Line 2</label>
            <input type="text" class="form-control" name="address_line2">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">City *</label>
              <input type="text" class="form-control" name="city" required>
            </div>
            <div class="form-group">
              <label class="form-label">State *</label>
              <input type="text" class="form-control" name="state" required>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Zip Code *</label>
              <input type="text" class="form-control" name="zip_code" required>
            </div>
            <div class="form-group">
              <label class="form-label">Country</label>
              <input type="text" class="form-control" name="country" value="USA">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Bedrooms</label>
              <input type="number" class="form-control" name="bedrooms" min="0">
            </div>
            <div class="form-group">
              <label class="form-label">Bathrooms</label>
              <input type="number" class="form-control" name="bathrooms" min="0" step="0.5">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Square Feet</label>
              <input type="number" class="form-control" name="square_feet" min="0">
            </div>
            <div class="form-group">
              <label class="form-label">Parking Spaces</label>
              <input type="number" class="form-control" name="parking_spaces" min="0" value="0">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Monthly Rent *</label>
              <input type="number" class="form-control" name="rent_amount" min="0" step="0.01" required>
            </div>
            <div class="form-group">
              <label class="form-label">Security Deposit</label>
              <input type="number" class="form-control" name="security_deposit" min="0" step="0.01">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select class="form-control" name="status">
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="maintenance">Maintenance</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">
              <input type="checkbox" name="pet_friendly"> Pet Friendly
            </label>
          </div>
          <div class="form-group">
            <label class="form-label">Description</label>
            <textarea class="form-control" name="description"></textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Amenities</label>
            <textarea class="form-control" name="amenities" placeholder="e.g., Pool, Gym, Parking"></textarea>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
        <button class="btn btn-primary" onclick="submitPropertyForm()">Add Property</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

function submitPropertyForm() {
  const form = document.getElementById('add-property-form');
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  
  // Convert checkbox
  data.pet_friendly = form.querySelector('[name="pet_friendly"]').checked;
  
  // Convert numbers
  ['bedrooms', 'bathrooms', 'square_feet', 'parking_spaces', 'rent_amount', 'security_deposit'].forEach(field => {
    if (data[field]) data[field] = parseFloat(data[field]);
  });

  apiRequest('/properties', {
    method: 'POST',
    body: JSON.stringify(data)
  })
  .then(response => {
    document.querySelector('.modal').remove();
    loadProperties();
    alert('Property added successfully!');
  })
  .catch(error => {
    console.error('Add property error:', error);
    alert('Failed to add property: ' + error.message);
  });
}

function viewProperty(id) {
  apiRequest(`/properties/${id}`)
    .then(data => {
      const property = data.property;
      const modal = document.createElement('div');
      modal.className = 'modal active';
      modal.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="modal-title">${property.property_name}</h3>
            <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
          </div>
          <div class="modal-body">
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px;">
              <div>
                <strong>Type:</strong> ${property.property_type}<br>
                <strong>Status:</strong> <span class="badge ${getStatusBadge(property.status)}">${property.status}</span><br>
                <strong>Bedrooms:</strong> ${property.bedrooms || 'N/A'}<br>
                <strong>Bathrooms:</strong> ${property.bathrooms || 'N/A'}<br>
                <strong>Square Feet:</strong> ${property.square_feet || 'N/A'}<br>
                <strong>Parking:</strong> ${property.parking_spaces || 0} spaces<br>
                <strong>Pet Friendly:</strong> ${property.pet_friendly ? 'Yes' : 'No'}
              </div>
              <div>
                <strong>Address:</strong><br>
                ${property.address_line1}<br>
                ${property.address_line2 ? property.address_line2 + '<br>' : ''}
                ${property.city}, ${property.state} ${property.zip_code}<br><br>
                <strong>Rent:</strong> $${formatNumber(property.rent_amount)}/month<br>
                <strong>Security Deposit:</strong> $${formatNumber(property.security_deposit || 0)}
              </div>
            </div>
            ${property.description ? `<div style="margin-top: 20px;"><strong>Description:</strong><br>${property.description}</div>` : ''}
            ${property.amenities ? `<div style="margin-top: 20px;"><strong>Amenities:</strong><br>${property.amenities}</div>` : ''}
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Close</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    });
}

function editProperty(id) {
  // Similar to add but with pre-filled data
  alert('Edit property functionality - would open edit form with property data');
}

function searchProperties(query) {
  const table = document.getElementById('properties-table');
  const rows = table.getElementsByTagName('tbody')[0].getElementsByTagName('tr');
  
  for (let row of rows) {
    const text = row.textContent.toLowerCase();
    row.style.display = text.includes(query.toLowerCase()) ? '' : 'none';
  }
}

function filterProperties(status) {
  if (!status) {
    loadProperties();
    return;
  }
  
  apiRequest(`/properties?status=${status}`)
    .then(data => {
      const tbody = document.querySelector('#properties-table tbody');
      tbody.innerHTML = data.properties.map(property => `
        <tr>
          <td><strong>${property.property_name}</strong></td>
          <td>${property.property_type}</td>
          <td>${property.address_line1}, ${property.city}, ${property.state}</td>
          <td>$${formatNumber(property.rent_amount)}/mo</td>
          <td><span class="badge ${getStatusBadge(property.status)}">${property.status}</span></td>
          <td>
            <button class="btn btn-sm btn-primary" onclick="viewProperty('${property.id}')">View</button>
            ${currentUser.role !== 'viewer' ? `
            <button class="btn btn-sm btn-secondary" onclick="editProperty('${property.id}')">Edit</button>
            ` : ''}
          </td>
        </tr>
      `).join('');
    });
}

window.loadProperties = loadProperties;
window.showAddPropertyModal = showAddPropertyModal;
window.submitPropertyForm = submitPropertyForm;
window.viewProperty = viewProperty;
window.editProperty = editProperty;
window.searchProperties = searchProperties;
window.filterProperties = filterProperties;