# User Guide - Rental Property Management System

## Table of Contents
1. [Getting Started](#getting-started)
2. [User Roles](#user-roles)
3. [Dashboard](#dashboard)
4. [Properties Management](#properties-management)
5. [Tenants Management](#tenants-management)
6. [Leases Management](#leases-management)
7. [Payments Management](#payments-management)
8. [Maintenance Requests](#maintenance-requests)
9. [User Management](#user-management)
10. [Tips and Best Practices](#tips-and-best-practices)

## Getting Started

### Logging In

1. Navigate to the application URL in your web browser
2. Enter your username and password
3. Click "Login"

**Demo Accounts:**
- Admin: `admin` / `password123`
- Manager: `manager1` / `password123`
- Viewer: `viewer1` / `password123`

### First Time Setup

After logging in for the first time:
1. Change your password (recommended)
2. Familiarize yourself with the dashboard
3. Review existing data (sample data is pre-loaded)

## User Roles

### Admin
**Full System Access**
- ✅ View all data
- ✅ Create, edit, delete properties
- ✅ Create, edit, delete tenants (with audit logging)
- ✅ Manage leases and payments
- ✅ Handle maintenance requests
- ✅ Manage users and roles
- ✅ View audit logs

**Use Case:** System administrators, property owners

### Manager
**Operational Management**
- ✅ View all data
- ✅ Create, edit, delete properties
- ✅ Create tenants (cannot edit existing)
- ✅ Manage leases and payments
- ✅ Handle maintenance requests
- ❌ Cannot edit tenant information
- ❌ Cannot manage users

**Use Case:** Property managers, office staff

### Viewer
**Read-Only Access**
- ✅ View all data
- ❌ Cannot create, edit, or delete anything

**Use Case:** Accountants, auditors, stakeholders

## Dashboard

The dashboard provides an at-a-glance view of your rental business:

### Statistics Cards
- **Total Properties**: Number of properties in the system
- **Active Tenants**: Currently active tenant count
- **Active Leases**: Number of active lease agreements
- **Monthly Revenue**: Total expected monthly rent from active leases

### Alerts Section
- **Expiring Leases**: Leases ending within 60 days
- **Overdue Payments**: Payments past their due date

### Quick Actions
- Click on any alert to view details
- Use "View" buttons to see full information
- Take action directly from alerts (record payments, view leases)

## Properties Management

### Viewing Properties

1. Click "Properties" in the sidebar
2. Browse the list of all properties
3. Use search box to find specific properties
4. Filter by status (Available, Occupied, Maintenance)

### Adding a Property (Admin/Manager)

1. Click "➕ Add Property"
2. Fill in required fields:
   - Property Name
   - Property Type
   - Address
   - City, State, Zip Code
   - Monthly Rent
3. Optional fields:
   - Bedrooms, Bathrooms
   - Square Feet
   - Amenities
   - Description
4. Click "Add Property"

### Property Details

Click "View" on any property to see:
- Complete address
- Property specifications
- Rental rates
- Current status
- Amenities and features

### Editing Properties (Admin/Manager)

1. Click "Edit" on a property
2. Modify desired fields
3. Click "Save Changes"

## Tenants Management

### Viewing Tenants

1. Click "Tenants" in the sidebar
2. Browse all tenant records
3. Search by name, email, or phone
4. Filter by status (Active, Pending, Inactive)

### Adding a Tenant (Admin/Manager)

1. Click "➕ Add Tenant"
2. Fill in required information:
   - First Name, Last Name
   - Phone Number
3. Optional but recommended:
   - Email
   - Date of Birth
   - Employment Information
   - Emergency Contact
4. Click "Add Tenant"

### Viewing Tenant Details

Click "View" on any tenant to see:
- Contact information
- Employment details
- Emergency contact
- Lease history
- Payment history

### Editing Tenants (Admin Only)

**⚠️ Important: Only Admins can edit tenant information**

1. Click "Edit" on a tenant (button only visible to Admins)
2. Modify any field as needed
3. Click "Save Changes"
4. **All changes are logged in the audit trail**

**What gets logged:**
- User who made the change
- Timestamp
- Old values
- New values
- IP address

### Viewing Audit Log (Admin Only)

To view tenant edit history:
1. View tenant details
2. Click "View Audit Log"
3. Review all historical changes

## Leases Management

### Viewing Leases

1. Click "Leases" in the sidebar
2. View all lease agreements
3. Filter by status (Active, Pending, Expired, Terminated)

### Creating a Lease (Admin/Manager)

1. Click "➕ Add Lease"
2. Select property (only available properties shown)
3. Select tenant
4. Set lease dates (start and end)
5. Rent amount auto-fills from property
6. Configure:
   - Security deposit
   - Rent due day
   - Late fees
   - Auto-renewal option
7. Add lease terms and conditions
8. Click "Create Lease"

**What happens automatically:**
- Property status changes to "Occupied"
- Tenant status changes to "Active"
- System validates no overlapping leases

### Viewing Lease Details

Click "View" on any lease to see:
- Property and tenant information
- Lease terms and dates
- Financial details
- Special conditions

### Terminating a Lease (Admin/Manager)

1. View lease details
2. Click "Terminate Lease"
3. Confirm termination
4. Property automatically becomes "Available"

## Payments Management

### Viewing Payments

1. Click "Payments" in the sidebar
2. View all payment records
3. Filter by status (Paid, Pending, Late, Partial)

### Adding a Payment Record (Admin/Manager)

1. Click "➕ Add Payment"
2. Select lease
3. Set due date
4. Amount auto-fills from lease
5. Optionally record payment immediately
6. Click "Add Payment"

### Recording a Payment (Admin/Manager)

**From Payments List:**
1. Click "Record" on pending payment
2. Enter payment amount
3. Select payment method
4. Add transaction ID (optional)
5. Click "Record Payment"

**From Dashboard Alerts:**
1. Click "Record Payment" on overdue payment
2. Follow same steps as above

**What happens:**
- Payment status updates automatically
- If full amount paid: Status = "Paid"
- If partial amount: Status = "Partial"
- Payment date is recorded

### Viewing Payment Details

Click "View" on any payment to see:
- Property and tenant information
- Due date and payment date
- Amount breakdown
- Payment method
- Transaction details

## Maintenance Requests

### Viewing Maintenance Requests

1. Click "Maintenance" in the sidebar
2. View all requests
3. Filter by:
   - Status (Open, In Progress, Completed, Cancelled)
   - Priority (Emergency, High, Medium, Low)

### Creating a Request (Admin/Manager)

1. Click "➕ Add Request"
2. Select property
3. Enter title and description
4. Set priority level
5. Optionally:
   - Schedule date
   - Assign to contractor
   - Estimate cost
6. Click "Create Request"

### Updating Request Status (Admin/Manager)

1. Click "View" on a request
2. Click "Update Status"
3. Modify:
   - Status
   - Priority
   - Scheduled/Completed dates
   - Actual cost
   - Assigned contractor
4. Click "Update"

### Priority Levels

- **Emergency**: Immediate attention required (e.g., water leak, no heat)
- **High**: Urgent but not emergency (e.g., broken appliance)
- **Medium**: Important but can wait (e.g., minor repairs)
- **Low**: Non-urgent (e.g., cosmetic issues)

## User Management

**Admin Only Feature**

### Viewing Users

1. Click "Users" in the sidebar
2. View all system users
3. See roles and status

### Adding a User

1. Click "➕ Add User"
2. Enter:
   - Username (minimum 3 characters)
   - Full Name
   - Email
   - Password (minimum 6 characters)
   - Role (Admin, Manager, or Viewer)
3. Click "Add User"

### Editing a User

1. Click "Edit" on a user
2. Modify:
   - Username
   - Full Name
   - Email
   - Role
   - Status (Active/Inactive)
   - Password (optional)
3. Click "Save Changes"

### Deleting a User

1. Click "Delete" on a user
2. Confirm deletion
3. **Note:** Cannot delete your own account

### Changing Your Password

1. Click your name in the sidebar
2. Select "Change Password"
3. Enter current password
4. Enter new password
5. Click "Change Password"

## Tips and Best Practices

### Property Management
- Keep property information up-to-date
- Add detailed descriptions and amenities
- Use clear, descriptive property names
- Update status promptly when properties become available

### Tenant Management
- Collect complete information during application
- Verify employment and income
- Keep emergency contact information current
- Document all tenant interactions in notes

### Lease Management
- Review leases 60 days before expiration
- Set up auto-renewal for reliable tenants
- Document all special conditions
- Keep lease terms consistent across properties

### Payment Management
- Record payments promptly
- Track late fees consistently
- Use transaction IDs for all payments
- Review overdue payments weekly

### Maintenance Requests
- Prioritize requests appropriately
- Assign contractors promptly
- Track actual costs vs. estimates
- Complete requests in a timely manner
- Document all work performed

### Security Best Practices
- Change default passwords immediately
- Use strong, unique passwords
- Log out when finished
- Don't share login credentials
- Review audit logs regularly (Admin)

### Data Entry Tips
- Use consistent formatting
- Fill in optional fields when possible
- Add notes for future reference
- Double-check important information
- Save work frequently

## Keyboard Shortcuts

- `Esc` - Close modal windows
- `Tab` - Navigate between form fields
- `Enter` - Submit forms (when focused on button)

## Getting Help

### Common Issues

**Can't log in:**
- Verify username and password
- Check caps lock
- Contact administrator

**Can't edit tenant:**
- Only Admins can edit tenants
- Contact your administrator

**Payment not recording:**
- Verify lease is active
- Check payment amount
- Ensure payment method is selected

**Lease creation fails:**
- Check for overlapping leases
- Verify property is available
- Ensure dates are valid (end > start)

### Support

For technical issues or questions:
- Contact your system administrator
- Review this user guide
- Check the README.md for technical details

## Glossary

- **Active Lease**: Current, valid lease agreement
- **Audit Log**: Record of all changes to tenant data
- **Available Property**: Property ready for new tenant
- **Late Fee**: Charge for overdue rent payment
- **Occupied Property**: Property with active lease
- **Pending Status**: Awaiting approval or action
- **Security Deposit**: Refundable deposit held during lease
- **Tenant**: Person renting a property
- **Lease Term**: Duration of rental agreement