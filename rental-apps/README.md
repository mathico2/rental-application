# Rental Property Management System

A comprehensive web-based application for managing rental properties, tenants, leases, payments, and maintenance requests with role-based access control.

## Features

### Core Functionality
- **Property Management**: Track properties with detailed information including type, location, amenities, and rental rates
- **Tenant Management**: Maintain tenant records with contact information, employment details, and payment history
- **Lease Tracking**: Manage lease agreements with automatic status updates and expiration alerts
- **Payment Processing**: Record and track rent payments with late fee calculations
- **Maintenance Requests**: Handle property maintenance with priority levels and status tracking
- **User Management**: Role-based access control (Admin, Manager, Viewer)

### Role-Based Access Control
- **Admin**: Full access including tenant editing, user management, and all CRUD operations
- **Manager**: Can manage properties, tenants, leases, payments, and maintenance
- **Viewer**: Read-only access to all data

### Key Features
- ✅ PostgreSQL database with comprehensive schema
- ✅ JWT-based authentication
- ✅ Audit logging for tenant edits (admin privilege)
- ✅ Responsive web interface
- ✅ Real-time dashboard with statistics
- ✅ Expiring lease alerts
- ✅ Overdue payment tracking
- ✅ Search and filtering capabilities

## Technology Stack

### Backend
- Node.js with Express.js
- PostgreSQL database
- JWT for authentication
- Bcrypt for password hashing
- Helmet for security headers
- CORS support

### Frontend
- Vanilla JavaScript (ES6+)
- Modern CSS with CSS Grid and Flexbox
- Responsive design
- Single Page Application (SPA) architecture

## Installation

### Prerequisites
- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

### Setup Instructions

1. **Clone or extract the project**
   ```bash
   cd rental-property-management
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your database credentials:
   ```
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=rental_management
   DB_USER=postgres
   DB_PASSWORD=your_password
   JWT_SECRET=your_secret_key
   PORT=3000
   ```

4. **Create PostgreSQL database**
   ```bash
   psql -U postgres
   CREATE DATABASE rental_management;
   \q
   ```

5. **Initialize database schema and seed data**
   ```bash
   npm run init-db
   ```

6. **Start the server**
   ```bash
   npm start
   ```
   
   For development with auto-reload:
   ```bash
   npm run dev
   ```

7. **Access the application**
   Open your browser and navigate to: `http://localhost:3000`

## Demo Accounts

The system comes with pre-configured demo accounts:

| Role    | Username  | Password    | Permissions                                    |
|---------|-----------|-------------|------------------------------------------------|
| Admin   | admin     | password123 | Full access including tenant editing & users   |
| Manager | manager1  | password123 | Manage properties, tenants, leases, payments   |
| Viewer  | viewer1   | password123 | Read-only access to all data                   |

⚠️ **Important**: Change these passwords immediately in production!

## Database Schema

### Main Tables
- **users**: System users with role-based access
- **properties**: Rental property information
- **tenants**: Tenant records and contact information
- **leases**: Lease agreements linking properties and tenants
- **payments**: Rent payment tracking
- **maintenance_requests**: Property maintenance tracking
- **audit_log**: Audit trail for sensitive operations

### Key Features
- UUID primary keys for all tables
- Automatic timestamp tracking (created_at, updated_at)
- Foreign key constraints for data integrity
- Indexes for optimized queries
- Database views for common queries
- Triggers for automatic updates

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Get current user info

### Properties
- `GET /api/properties` - List all properties
- `GET /api/properties/:id` - Get property details
- `POST /api/properties` - Create property (Admin/Manager)
- `PUT /api/properties/:id` - Update property (Admin/Manager)
- `DELETE /api/properties/:id` - Delete property (Admin/Manager)
- `GET /api/properties/stats/summary` - Get property statistics

### Tenants
- `GET /api/tenants` - List all tenants
- `GET /api/tenants/:id` - Get tenant details
- `GET /api/tenants/:id/details` - Get tenant with lease and payment history
- `POST /api/tenants` - Create tenant (Admin/Manager)
- `PUT /api/tenants/:id` - Update tenant (Admin only)
- `DELETE /api/tenants/:id` - Delete tenant (Admin only)
- `GET /api/tenants/:id/audit-log` - Get tenant audit history (Admin only)

### Leases
- `GET /api/leases` - List all leases
- `GET /api/leases/:id` - Get lease details
- `POST /api/leases` - Create lease (Admin/Manager)
- `PUT /api/leases/:id` - Update lease (Admin/Manager)
- `DELETE /api/leases/:id` - Delete lease (Admin/Manager)
- `GET /api/leases/alerts/expiring` - Get expiring leases

### Payments
- `GET /api/payments` - List all payments
- `GET /api/payments/:id` - Get payment details
- `POST /api/payments` - Create payment (Admin/Manager)
- `PUT /api/payments/:id` - Update payment (Admin/Manager)
- `POST /api/payments/:id/record` - Record payment (Admin/Manager)
- `DELETE /api/payments/:id` - Delete payment (Admin/Manager)
- `GET /api/payments/alerts/overdue` - Get overdue payments

### Maintenance
- `GET /api/maintenance` - List all maintenance requests
- `GET /api/maintenance/:id` - Get maintenance details
- `POST /api/maintenance` - Create request (Admin/Manager)
- `PUT /api/maintenance/:id` - Update request (Admin/Manager)
- `DELETE /api/maintenance/:id` - Delete request (Admin/Manager)

### Users (Admin Only)
- `GET /api/users` - List all users
- `GET /api/users/:id` - Get user details
- `POST /api/users` - Create user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user
- `PUT /api/users/me/change-password` - Change own password

## Security Features

1. **Authentication**: JWT-based token authentication
2. **Authorization**: Role-based access control (RBAC)
3. **Password Security**: Bcrypt hashing with salt rounds
4. **Audit Logging**: All tenant edits are logged with user, timestamp, and changes
5. **Security Headers**: Helmet.js for HTTP security headers
6. **Rate Limiting**: Protection against brute force attacks
7. **CORS**: Configurable cross-origin resource sharing
8. **Input Validation**: Express-validator for request validation

## Tenant Editing with Admin Privilege

Only users with **Admin** role can edit tenant information. All edits are:
- Logged in the audit_log table
- Include old and new values
- Track user, IP address, and timestamp
- Viewable through the audit log endpoint

## Development

### Project Structure
```
rental-property-management/
├── config/
│   └── database.js          # Database configuration
├── database/
│   ├── schema.sql           # Database schema
│   └── seed-data.sql        # Sample data
├── middleware/
│   └── auth.js              # Authentication middleware
├── routes/
│   ├── auth.js              # Authentication routes
│   ├── properties.js        # Property routes
│   ├── tenants.js           # Tenant routes
│   ├── leases.js            # Lease routes
│   ├── payments.js          # Payment routes
│   ├── maintenance.js       # Maintenance routes
│   └── users.js             # User routes
├── public/
│   ├── css/
│   │   └── styles.css       # Application styles
│   ├── js/
│   │   ├── app.js           # Core application
│   │   ├── properties.js    # Property management
│   │   ├── tenants.js       # Tenant management
│   │   ├── leases.js        # Lease management
│   │   ├── payments.js      # Payment management
│   │   ├── maintenance.js   # Maintenance management
│   │   └── users.js         # User management
│   └── index.html           # Main HTML file
├── scripts/
│   └── init-database.js     # Database initialization
├── server.js                # Express server
├── package.json             # Dependencies
├── .env.example             # Environment template
└── README.md                # This file
```

### Adding New Features
1. Create database migrations if needed
2. Add API endpoints in appropriate route file
3. Update frontend JavaScript for UI
4. Test with different user roles
5. Update documentation

## Troubleshooting

### Database Connection Issues
- Verify PostgreSQL is running: `sudo service postgresql status`
- Check database credentials in `.env`
- Ensure database exists: `psql -U postgres -l`

### Port Already in Use
- Change PORT in `.env` file
- Kill process using port: `lsof -ti:3000 | xargs kill`

### Authentication Errors
- Clear browser localStorage
- Verify JWT_SECRET is set in `.env`
- Check token expiration settings

## Production Deployment

### Security Checklist
- [ ] Change all default passwords
- [ ] Set strong JWT_SECRET
- [ ] Enable HTTPS
- [ ] Configure proper CORS origins
- [ ] Set up database backups
- [ ] Enable PostgreSQL SSL
- [ ] Review and restrict database permissions
- [ ] Set up monitoring and logging
- [ ] Configure rate limiting
- [ ] Review audit logs regularly

### Environment Variables for Production
```
NODE_ENV=production
DB_HOST=your_production_host
DB_PORT=5432
DB_NAME=rental_management
DB_USER=rental_user
DB_PASSWORD=strong_password
JWT_SECRET=very_strong_secret_key
JWT_EXPIRES_IN=24h
PORT=3000
ALLOWED_ORIGINS=https://yourdomain.com
```

## Support and Contribution

For issues, questions, or contributions, please refer to the project repository.

## License

MIT License - See LICENSE file for details

## Acknowledgments

Built with modern web technologies for efficient rental property management.