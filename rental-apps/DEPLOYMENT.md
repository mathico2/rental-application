# Deployment Guide - Rental Property Management System

This guide provides step-by-step instructions for deploying the Rental Property Management System to production.

## Prerequisites

- PostgreSQL database server (v12+)
- Node.js runtime (v14+)
- Web server (Nginx/Apache) or cloud platform
- SSL certificate for HTTPS
- Domain name (optional but recommended)

## Deployment Options

### Option 1: Traditional Server Deployment

#### 1. Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Install PM2 for process management
sudo npm install -g pm2
```

#### 2. Database Setup

```bash
# Switch to postgres user
sudo -u postgres psql

# Create database and user
CREATE DATABASE rental_management;
CREATE USER rental_user WITH ENCRYPTED PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE rental_management TO rental_user;
\q
```

#### 3. Application Deployment

```bash
# Create application directory
sudo mkdir -p /var/www/rental-management
cd /var/www/rental-management

# Copy application files
# (Upload your files via SCP, Git, or other method)

# Install dependencies
npm install --production

# Create .env file
nano .env
```

Add production environment variables:
```
NODE_ENV=production
DB_HOST=localhost
DB_PORT=5432
DB_NAME=rental_management
DB_USER=rental_user
DB_PASSWORD=your_secure_password
JWT_SECRET=your_very_strong_jwt_secret_key_here
JWT_EXPIRES_IN=24h
PORT=3000
ALLOWED_ORIGINS=https://yourdomain.com
```

#### 4. Initialize Database

```bash
npm run init-db
```

#### 5. Start Application with PM2

```bash
# Start application
pm2 start server.js --name rental-management

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
```

#### 6. Configure Nginx as Reverse Proxy

```bash
# Install Nginx
sudo apt install -y nginx

# Create Nginx configuration
sudo nano /etc/nginx/sites-available/rental-management
```

Add configuration:
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/rental-management /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

#### 7. Setup SSL with Let's Encrypt

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtain SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal is configured automatically
```

### Option 2: Docker Deployment

#### 1. Create Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

EXPOSE 3000

CMD ["node", "server.js"]
```

#### 2. Create docker-compose.yml

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:14-alpine
    environment:
      POSTGRES_DB: rental_management
      POSTGRES_USER: rental_user
      POSTGRES_PASSWORD: your_secure_password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: production
      DB_HOST: postgres
      DB_PORT: 5432
      DB_NAME: rental_management
      DB_USER: rental_user
      DB_PASSWORD: your_secure_password
      JWT_SECRET: your_jwt_secret
    depends_on:
      - postgres

volumes:
  postgres_data:
```

#### 3. Deploy with Docker

```bash
# Build and start containers
docker-compose up -d

# Initialize database
docker-compose exec app npm run init-db

# View logs
docker-compose logs -f
```

### Option 3: Cloud Platform Deployment

#### Heroku

```bash
# Install Heroku CLI
# Login to Heroku
heroku login

# Create app
heroku create rental-management-app

# Add PostgreSQL addon
heroku addons:create heroku-postgresql:hobby-dev

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your_jwt_secret
heroku config:set JWT_EXPIRES_IN=24h

# Deploy
git push heroku main

# Initialize database
heroku run npm run init-db
```

#### AWS (EC2 + RDS)

1. Launch EC2 instance (Ubuntu 20.04 LTS)
2. Create RDS PostgreSQL instance
3. Configure security groups
4. Follow "Traditional Server Deployment" steps
5. Use RDS endpoint for DB_HOST

#### DigitalOcean

1. Create Droplet (Ubuntu 20.04)
2. Create Managed PostgreSQL Database
3. Follow "Traditional Server Deployment" steps
4. Use managed database connection string

## Post-Deployment Tasks

### 1. Change Default Passwords

```bash
# Access the application
# Login as admin
# Navigate to User Management
# Change passwords for all default accounts
```

### 2. Configure Backups

```bash
# Create backup script
sudo nano /usr/local/bin/backup-rental-db.sh
```

Add:
```bash
#!/bin/bash
BACKUP_DIR="/var/backups/rental-management"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

pg_dump -U rental_user rental_management > $BACKUP_DIR/backup_$DATE.sql
gzip $BACKUP_DIR/backup_$DATE.sql

# Keep only last 30 days
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +30 -delete
```

```bash
# Make executable
sudo chmod +x /usr/local/bin/backup-rental-db.sh

# Add to crontab (daily at 2 AM)
sudo crontab -e
0 2 * * * /usr/local/bin/backup-rental-db.sh
```

### 3. Setup Monitoring

```bash
# Install monitoring tools
pm2 install pm2-logrotate

# Configure log rotation
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 30
```

### 4. Security Hardening

```bash
# Configure firewall
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable

# Disable root login
sudo nano /etc/ssh/sshd_config
# Set: PermitRootLogin no
sudo systemctl restart sshd

# Keep system updated
sudo apt update && sudo apt upgrade -y
```

## Maintenance

### Update Application

```bash
# Pull latest changes
cd /var/www/rental-management
git pull origin main

# Install dependencies
npm install --production

# Restart application
pm2 restart rental-management
```

### Database Maintenance

```bash
# Vacuum database
sudo -u postgres psql rental_management -c "VACUUM ANALYZE;"

# Check database size
sudo -u postgres psql rental_management -c "SELECT pg_size_pretty(pg_database_size('rental_management'));"
```

### View Logs

```bash
# Application logs
pm2 logs rental-management

# Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql-14-main.log
```

## Troubleshooting

### Application Won't Start

```bash
# Check PM2 status
pm2 status

# View error logs
pm2 logs rental-management --err

# Check environment variables
pm2 env 0
```

### Database Connection Issues

```bash
# Test database connection
psql -U rental_user -d rental_management -h localhost

# Check PostgreSQL status
sudo systemctl status postgresql

# View PostgreSQL logs
sudo journalctl -u postgresql
```

### High Memory Usage

```bash
# Check memory usage
free -h
pm2 monit

# Restart application
pm2 restart rental-management
```

## Scaling

### Horizontal Scaling

```bash
# Run multiple instances
pm2 start server.js -i max --name rental-management

# Or specify number of instances
pm2 start server.js -i 4 --name rental-management
```

### Database Optimization

```sql
-- Add indexes for frequently queried columns
CREATE INDEX idx_payments_due_date ON payments(due_date);
CREATE INDEX idx_leases_dates ON leases(lease_start_date, lease_end_date);

-- Analyze query performance
EXPLAIN ANALYZE SELECT * FROM payments WHERE status = 'pending';
```

## Rollback Procedure

```bash
# Stop application
pm2 stop rental-management

# Restore database backup
gunzip < /var/backups/rental-management/backup_YYYYMMDD_HHMMSS.sql.gz | psql -U rental_user rental_management

# Revert code
git checkout previous_commit_hash

# Restart application
pm2 restart rental-management
```

## Support

For deployment issues or questions, refer to:
- Application logs: `pm2 logs`
- System logs: `journalctl`
- Database logs: PostgreSQL log files
- Nginx logs: `/var/log/nginx/`