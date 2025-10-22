# Installation Guide - Rental Property Management System

This guide will walk you through installing and setting up the Rental Property Management System step by step.

## System Requirements

### Minimum Requirements
- **Operating System**: Linux (Ubuntu 20.04+), macOS, or Windows 10+
- **Node.js**: Version 14.x or higher
- **PostgreSQL**: Version 12.x or higher
- **RAM**: 2GB minimum
- **Disk Space**: 500MB minimum
- **Browser**: Modern browser (Chrome, Firefox, Safari, Edge)

### Recommended Requirements
- **Node.js**: Version 18.x
- **PostgreSQL**: Version 14.x
- **RAM**: 4GB or more
- **Disk Space**: 2GB or more

## Pre-Installation Checklist

- [ ] Node.js installed
- [ ] PostgreSQL installed and running
- [ ] Database credentials available
- [ ] Port 3000 available (or alternative port chosen)
- [ ] Text editor or IDE installed

## Installation Steps

### Step 1: Verify Node.js Installation

```bash
node --version
npm --version
```

Expected output: Node.js v14+ and npm v6+

**If not installed:**

**Ubuntu/Debian:**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**macOS (with Homebrew):**
```bash
brew install node
```

**Windows:**
Download from https://nodejs.org/

### Step 2: Verify PostgreSQL Installation

```bash
psql --version
```

Expected output: PostgreSQL 12+

**If not installed:**

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
```

**macOS (with Homebrew):**
```bash
brew install postgresql
brew services start postgresql
```

**Windows:**
Download from https://www.postgresql.org/download/windows/

### Step 3: Extract/Clone Project Files

```bash
# If you have a zip file
unzip rental-property-management.zip
cd rental-property-management

# Or if using git
git clone <repository-url>
cd rental-property-management
```

### Step 4: Install Dependencies

```bash
npm install
```

This will install all required packages:
- express
- pg (PostgreSQL client)
- bcrypt
- jsonwebtoken
- dotenv
- cors
- helmet
- express-rate-limit
- express-validator

**Expected output:** Dependencies installed successfully

### Step 5: Create PostgreSQL Database

**Option A: Using psql command line**

```bash
# Connect to PostgreSQL
sudo -u postgres psql

# Or on Windows/macOS
psql -U postgres
```

Then run:
```sql
-- Create database
CREATE DATABASE rental_management;

-- Create user (optional but recommended)
CREATE USER rental_user WITH ENCRYPTED PASSWORD 'your_secure_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE rental_management TO rental_user;

-- Exit
\q
```

**Option B: Using pgAdmin**

1. Open pgAdmin
2. Right-click "Databases" → "Create" → "Database"
3. Name: `rental_management`
4. Click "Save"

### Step 6: Configure Environment Variables

```bash
# Copy example environment file
cp .env.example .env

# Edit the file
nano .env
# Or use your preferred editor: code .env, vim .env, etc.
```

**Configure these variables:**

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=rental_management
DB_USER=postgres
DB_PASSWORD=your_postgres_password

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRES_IN=24h

# Server Configuration
PORT=3000
NODE_ENV=development

# CORS Configuration
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:8080
```

**Important Notes:**
- Replace `your_postgres_password` with your actual PostgreSQL password
- Generate a strong JWT_SECRET (use a password generator)
- Keep this file secure and never commit it to version control

### Step 7: Initialize Database Schema and Data

```bash
npm run init-db
```

**Expected output:**
```
🔄 Connecting to PostgreSQL database...
📋 Creating database schema...
✓ Schema created successfully
🌱 Seeding database with sample data...
✓ Sample data inserted successfully

✅ Database initialization completed!

📝 Demo Accounts:
   Admin:   username: admin     password: password123
   Manager: username: manager1  password: password123
   Viewer:  username: viewer1   password: password123

⚠️  Note: Please change these passwords in production!
```

**If you see errors:**
- Check database credentials in .env
- Verify PostgreSQL is running: `sudo service postgresql status`
- Check database exists: `psql -U postgres -l`

### Step 8: Start the Application

```bash
npm start
```

**Expected output:**
```
==================================================
🏢 Rental Property Management System
==================================================
✓ Server running on port 3000
✓ Environment: development
✓ API Base URL: http://localhost:3000/api
✓ Health Check: http://localhost:3000/health
==================================================
✓ Connected to PostgreSQL database
```

**For development with auto-reload:**
```bash
npm run dev
```

### Step 9: Access the Application

1. Open your web browser
2. Navigate to: `http://localhost:3000`
3. You should see the login page

### Step 10: Test Login

**Try logging in with demo accounts:**

1. **Admin Account:**
   - Username: `admin`
   - Password: `password123`

2. **Manager Account:**
   - Username: `manager1`
   - Password: `password123`

3. **Viewer Account:**
   - Username: `viewer1`
   - Password: `password123`

## Verification Checklist

After installation, verify these features:

### Basic Functionality
- [ ] Login page loads correctly
- [ ] Can log in with admin account
- [ ] Dashboard displays statistics
- [ ] Can navigate between pages
- [ ] Can log out successfully

### Admin Features
- [ ] Can view all properties
- [ ] Can add new property
- [ ] Can view all tenants
- [ ] Can edit tenant information
- [ ] Can view users page
- [ ] Can add new user

### Manager Features
- [ ] Can view properties and tenants
- [ ] Can add properties
- [ ] Can add tenants
- [ ] Cannot edit existing tenants
- [ ] Cannot access users page

### Viewer Features
- [ ] Can view all data
- [ ] Cannot see "Add" buttons
- [ ] Cannot see "Edit" buttons
- [ ] Cannot see "Delete" buttons

## Troubleshooting

### Issue: "Cannot connect to database"

**Solution:**
1. Check PostgreSQL is running:
   ```bash
   sudo service postgresql status
   # Or on macOS
   brew services list
   ```

2. Verify database credentials in .env
3. Test connection manually:
   ```bash
   psql -U postgres -d rental_management
   ```

### Issue: "Port 3000 already in use"

**Solution:**
1. Change PORT in .env file:
   ```env
   PORT=3001
   ```

2. Or kill process using port 3000:
   ```bash
   # Find process
   lsof -ti:3000
   # Kill process
   kill -9 $(lsof -ti:3000)
   ```

### Issue: "Module not found"

**Solution:**
```bash
# Remove node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Issue: "Database initialization fails"

**Solution:**
1. Drop and recreate database:
   ```sql
   DROP DATABASE IF EXISTS rental_management;
   CREATE DATABASE rental_management;
   ```

2. Run init script again:
   ```bash
   npm run init-db
   ```

### Issue: "Cannot log in"

**Solution:**
1. Verify database was initialized:
   ```bash
   psql -U postgres -d rental_management -c "SELECT COUNT(*) FROM users;"
   ```

2. Check browser console for errors (F12)
3. Verify JWT_SECRET is set in .env
4. Clear browser cache and localStorage

### Issue: "Page not loading"

**Solution:**
1. Check server is running
2. Verify correct URL (http://localhost:3000)
3. Check browser console for errors
4. Try different browser

## Post-Installation Steps

### 1. Change Default Passwords

**Important:** Change all demo account passwords immediately!

1. Log in as admin
2. Go to Users page
3. Edit each user
4. Set new strong passwords

### 2. Create Your Users

1. Log in as admin
2. Go to Users page
3. Click "Add User"
4. Create accounts for your team

### 3. Configure for Your Environment

Edit .env for your specific needs:
- Set appropriate ALLOWED_ORIGINS
- Configure JWT_EXPIRES_IN
- Set NODE_ENV to production when ready

### 4. Backup Database

Set up regular backups:
```bash
# Manual backup
pg_dump -U postgres rental_management > backup.sql

# Restore from backup
psql -U postgres rental_management < backup.sql
```

### 5. Review Security Settings

- [ ] Changed all default passwords
- [ ] Set strong JWT_SECRET
- [ ] Configured CORS properly
- [ ] Reviewed user permissions
- [ ] Set up database backups

## Development vs Production

### Development Setup (Current)
- NODE_ENV=development
- Detailed error messages
- Hot reload with nodemon
- Sample data included

### Production Setup (When Ready)
- NODE_ENV=production
- Minimal error messages
- Process manager (PM2)
- Real data only
- HTTPS enabled
- Regular backups
- Monitoring enabled

See DEPLOYMENT.md for production setup instructions.

## Getting Help

### Check Logs

**Application logs:**
```bash
# If using npm start
Check terminal output

# If using PM2
pm2 logs rental-management
```

**Database logs:**
```bash
# Ubuntu/Debian
sudo tail -f /var/log/postgresql/postgresql-14-main.log

# macOS
tail -f /usr/local/var/log/postgres.log
```

### Common Commands

```bash
# Start application
npm start

# Start with auto-reload
npm run dev

# Initialize database
npm run init-db

# Check application health
curl http://localhost:3000/health

# Test database connection
psql -U postgres -d rental_management -c "SELECT COUNT(*) FROM users;"
```

### Support Resources

- README.md - Overview and features
- USER_GUIDE.md - How to use the application
- DEPLOYMENT.md - Production deployment
- API documentation - In README.md

## Next Steps

1. ✅ Complete installation
2. ✅ Verify all features work
3. ✅ Change default passwords
4. ✅ Create your users
5. ✅ Add your properties
6. ✅ Add your tenants
7. ✅ Create leases
8. ✅ Start managing your rentals!

## Success!

If you've completed all steps and can log in successfully, congratulations! Your Rental Property Management System is ready to use.

Start by:
1. Exploring the dashboard
2. Adding your first property
3. Adding your first tenant
4. Creating your first lease

Refer to USER_GUIDE.md for detailed usage instructions.