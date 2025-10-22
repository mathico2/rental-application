// Users Management (Admin Only)

function loadUsers() {
  if (currentUser.role !== 'admin') {
    showError('Access denied. Admin privileges required.');
    return;
  }
  
  setActiveNav(6);
  
  apiRequest('/users')
    .then(data => {
      document.getElementById('main-content').innerHTML = `
        <div class="content-header">
          <h1>User Management</h1>
          <button class="btn btn-primary" onclick="showAddUserModal()">
            ➕ Add User
          </button>
        </div>

        <div class="table-container">
          <div class="table-header">
            <h3 class="table-title">All Users (${data.count})</h3>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last Login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${data.users.map(user => `
                <tr>
                  <td><strong>${user.username}</strong></td>
                  <td>${user.full_name}</td>
                  <td>${user.email}</td>
                  <td><span class="badge badge-info">${user.role}</span></td>
                  <td><span class="badge ${user.is_active ? 'badge-success' : 'badge-secondary'}">
                    ${user.is_active ? 'Active' : 'Inactive'}
                  </span></td>
                  <td>${user.last_login ? formatDate(user.last_login) : 'Never'}</td>
                  <td>
                    <button class="btn btn-sm btn-secondary" onclick="editUser('${user.id}')">Edit</button>
                    ${user.id !== currentUser.id ? `
                    <button class="btn btn-sm btn-danger" onclick="deleteUser('${user.id}', '${user.username}')">Delete</button>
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
      console.error('Load users error:', error);
      showError('Failed to load users');
    });
}

function showAddUserModal() {
  const modal = document.createElement('div');
  modal.className = 'modal active';
  modal.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h3 class="modal-title">Add New User</h3>
        <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
      </div>
      <div class="modal-body">
        <form id="add-user-form">
          <div class="form-group">
            <label class="form-label">Username *</label>
            <input type="text" class="form-control" name="username" required minlength="3">
          </div>
          <div class="form-group">
            <label class="form-label">Full Name *</label>
            <input type="text" class="form-control" name="full_name" required>
          </div>
          <div class="form-group">
            <label class="form-label">Email *</label>
            <input type="email" class="form-control" name="email" required>
          </div>
          <div class="form-group">
            <label class="form-label">Password *</label>
            <input type="password" class="form-control" name="password" required minlength="6">
          </div>
          <div class="form-group">
            <label class="form-label">Role *</label>
            <select class="form-control" name="role" required>
              <option value="viewer">Viewer - Read-only access</option>
              <option value="manager">Manager - Can manage properties, tenants, leases</option>
              <option value="admin">Admin - Full access including user management</option>
            </select>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
        <button class="btn btn-primary" onclick="submitUserForm()">Add User</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

function submitUserForm() {
  const form = document.getElementById('add-user-form');
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());

  apiRequest('/users', {
    method: 'POST',
    body: JSON.stringify(data)
  })
  .then(response => {
    document.querySelector('.modal').remove();
    loadUsers();
    alert('User created successfully!');
  })
  .catch(error => {
    console.error('Add user error:', error);
    alert('Failed to create user: ' + (error.error || error.message));
  });
}

function editUser(id) {
  apiRequest(`/users/${id}`)
    .then(data => {
      const user = data.user;
      const modal = document.createElement('div');
      modal.className = 'modal active';
      modal.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h3 class="modal-title">Edit User - ${user.username}</h3>
            <button class="modal-close" onclick="this.closest('.modal').remove()">×</button>
          </div>
          <div class="modal-body">
            <form id="edit-user-form">
              <div class="form-group">
                <label class="form-label">Username</label>
                <input type="text" class="form-control" name="username" value="${user.username}">
              </div>
              <div class="form-group">
                <label class="form-label">Full Name</label>
                <input type="text" class="form-control" name="full_name" value="${user.full_name}">
              </div>
              <div class="form-group">
                <label class="form-label">Email</label>
                <input type="email" class="form-control" name="email" value="${user.email}">
              </div>
              <div class="form-group">
                <label class="form-label">Role</label>
                <select class="form-control" name="role">
                  <option value="viewer" ${user.role === 'viewer' ? 'selected' : ''}>Viewer</option>
                  <option value="manager" ${user.role === 'manager' ? 'selected' : ''}>Manager</option>
                  <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Status</label>
                <select class="form-control" name="is_active">
                  <option value="true" ${user.is_active ? 'selected' : ''}>Active</option>
                  <option value="false" ${!user.is_active ? 'selected' : ''}>Inactive</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">New Password (leave blank to keep current)</label>
                <input type="password" class="form-control" name="password" minlength="6">
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
            <button class="btn btn-primary" onclick="submitEditUserForm('${user.id}')">Save Changes</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    });
}

function submitEditUserForm(userId) {
  const form = document.getElementById('edit-user-form');
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());
  
  // Convert is_active to boolean
  data.is_active = data.is_active === 'true';
  
  // Remove password if empty
  if (!data.password) {
    delete data.password;
  }

  apiRequest(`/users/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  })
  .then(response => {
    document.querySelector('.modal').remove();
    loadUsers();
    alert('User updated successfully!');
  })
  .catch(error => {
    console.error('Update user error:', error);
    alert('Failed to update user: ' + (error.error || error.message));
  });
}

function deleteUser(id, username) {
  if (!confirm(`Are you sure you want to delete user "${username}"? This action cannot be undone.`)) {
    return;
  }

  apiRequest(`/users/${id}`, {
    method: 'DELETE'
  })
  .then(response => {
    loadUsers();
    alert('User deleted successfully!');
  })
  .catch(error => {
    console.error('Delete user error:', error);
    alert('Failed to delete user: ' + (error.error || error.message));
  });
}

window.loadUsers = loadUsers;
window.showAddUserModal = showAddUserModal;
window.submitUserForm = submitUserForm;
window.editUser = editUser;
window.submitEditUserForm = submitEditUserForm;
window.deleteUser = deleteUser;