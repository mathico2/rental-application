-- Drop the foreign key constraint
--ALTER TABLE properties DROP CONSTRAINT IF EXISTS properties_created_by_fkey;

-- Drop tables if they exist
--DROP TABLE IF EXISTS payments CASCADE;
--DROP TABLE IF EXISTS maintenance_requests CASCADE;
--DROP TABLE IF EXISTS leases CASCADE;
--DROP TABLE IF EXISTS tenants CASCADE;
--DROP TABLE IF EXISTS properties CASCADE;

--DROP TABLE IF EXISTS users CASCADE;
--DROP TABLE IF EXISTS audit_log;

-- Drop types if they exist
--DROP TYPE IF EXISTS maintenance_status CASCADE;
--DROP TYPE IF EXISTS maintenance_priority CASCADE;
--DROP TYPE IF EXISTS payment_status CASCADE;
--DROP TYPE IF EXISTS payment_method CASCADE;
--DROP TYPE IF EXISTS lease_status CASCADE;
--DROP TYPE IF EXISTS tenant_status CASCADE;
--DROP TYPE IF EXISTS property_status CASCADE;
--DROP TYPE IF EXISTS property_type CASCADE;
--DROP TYPE IF EXISTS user_role CASCADE;

-- Rental Property Management System - PostgreSQL Database Schema
-- Created: 2025-10-19

-- Enable UUID extension for generating unique IDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- USERS AND AUTHENTICATION
-- ============================================

-- User roles enum
--CREATE TYPE user_role AS ENUM ('admin', 'manager', 'viewer');

DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
           CREATE TYPE user_role AS ENUM ('admin', 'manager', 'viewer');
        END IF;
    END $$;

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role user_role NOT NULL DEFAULT 'viewer',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP
);

-- ============================================
-- PROPERTIES
-- ============================================

-- Property types enum
CREATE TYPE property_type AS ENUM ('apartment', 'house', 'condo', 'townhouse', 'commercial', 'other');

-- Property status enum
CREATE TYPE property_status AS ENUM ('available', 'occupied', 'maintenance', 'unavailable');

-- Properties table
CREATE TABLE properties (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_name VARCHAR(100) NOT NULL,
    property_type property_type NOT NULL,
    address_line1 VARCHAR(200) NOT NULL,
    address_line2 VARCHAR(200),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(50) NOT NULL,
    zip_code VARCHAR(20) NOT NULL,
    country VARCHAR(50) DEFAULT 'USA',
    bedrooms INTEGER,
    bathrooms DECIMAL(3,1),
    square_feet INTEGER,
    rent_amount DECIMAL(10,2) NOT NULL,
    security_deposit DECIMAL(10,2),
    status property_status DEFAULT 'available',
    description TEXT,
    amenities TEXT,
    parking_spaces INTEGER DEFAULT 0,
    pet_friendly BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id)
);

-- ============================================
-- TENANTS
-- ============================================

-- Tenant status enum
CREATE TYPE tenant_status AS ENUM ('active', 'inactive', 'pending', 'evicted');

-- Tenants table
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(20) NOT NULL,
    alternate_phone VARCHAR(20),
    date_of_birth DATE,
    ssn_last4 VARCHAR(4),
    emergency_contact_name VARCHAR(100),
    emergency_contact_phone VARCHAR(20),
    employer VARCHAR(100),
    employer_phone VARCHAR(20),
    monthly_income DECIMAL(10,2),
    status tenant_status DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id)
);

-- ============================================
-- LEASES
-- ============================================

-- Lease status enum
CREATE TYPE lease_status AS ENUM ('active', 'expired', 'terminated', 'pending');

-- Leases table
CREATE TABLE leases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    lease_start_date DATE NOT NULL,
    lease_end_date DATE NOT NULL,
    monthly_rent DECIMAL(10,2) NOT NULL,
    security_deposit DECIMAL(10,2) NOT NULL,
    rent_due_day INTEGER DEFAULT 1,
    status lease_status DEFAULT 'pending',
    lease_terms TEXT,
    special_conditions TEXT,
    auto_renew BOOLEAN DEFAULT false,
    notice_period_days INTEGER DEFAULT 30,
    late_fee_amount DECIMAL(10,2),
    late_fee_grace_days INTEGER DEFAULT 5,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id),
    CONSTRAINT valid_lease_dates CHECK (lease_end_date > lease_start_date)
);

-- ============================================
-- PAYMENTS
-- ============================================

-- Payment status enum
CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'late', 'partial', 'failed');

-- Payment method enum
CREATE TYPE payment_method AS ENUM ('cash', 'check', 'bank_transfer', 'credit_card', 'online', 'other');

-- Payments table
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lease_id UUID NOT NULL REFERENCES leases(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    payment_date DATE NOT NULL,
    due_date DATE NOT NULL,
    amount_due DECIMAL(10,2) NOT NULL,
    amount_paid DECIMAL(10,2) DEFAULT 0,
    late_fee DECIMAL(10,2) DEFAULT 0,
    payment_method payment_method,
    status payment_status DEFAULT 'pending',
    transaction_id VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    recorded_by UUID REFERENCES users(id)
);

-- ============================================
-- MAINTENANCE REQUESTS
-- ============================================

-- Maintenance priority enum
CREATE TYPE maintenance_priority AS ENUM ('low', 'medium', 'high', 'emergency');

-- Maintenance status enum
CREATE TYPE maintenance_status AS ENUM ('open', 'in_progress', 'completed', 'cancelled');

-- Maintenance requests table
CREATE TABLE maintenance_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants(id) ON DELETE SET NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    priority maintenance_priority DEFAULT 'medium',
    status maintenance_status DEFAULT 'open',
    reported_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    scheduled_date TIMESTAMP,
    completed_date TIMESTAMP,
    estimated_cost DECIMAL(10,2),
    actual_cost DECIMAL(10,2),
    assigned_to VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- AUDIT LOG (for tracking tenant edits)
-- ============================================

-- Audit log table
CREATE TABLE audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(50) NOT NULL,
    table_name VARCHAR(50) NOT NULL,
    record_id UUID NOT NULL,
    old_values JSONB,
    new_values JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

-- Users indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);

-- Properties indexes
CREATE INDEX idx_properties_status ON properties(status);
CREATE INDEX idx_properties_city ON properties(city);
CREATE INDEX idx_properties_type ON properties(property_type);

-- Tenants indexes
CREATE INDEX idx_tenants_status ON tenants(status);
CREATE INDEX idx_tenants_email ON tenants(email);
CREATE INDEX idx_tenants_phone ON tenants(phone);
CREATE INDEX idx_tenants_name ON tenants(last_name, first_name);

-- Leases indexes
CREATE INDEX idx_leases_property ON leases(property_id);
CREATE INDEX idx_leases_tenant ON leases(tenant_id);
CREATE INDEX idx_leases_status ON leases(status);
CREATE INDEX idx_leases_dates ON leases(lease_start_date, lease_end_date);

-- Payments indexes
CREATE INDEX idx_payments_lease ON payments(lease_id);
CREATE INDEX idx_payments_tenant ON payments(tenant_id);
CREATE INDEX idx_payments_property ON payments(property_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_due_date ON payments(due_date);

-- Maintenance indexes
CREATE INDEX idx_maintenance_property ON maintenance_requests(property_id);
CREATE INDEX idx_maintenance_tenant ON maintenance_requests(tenant_id);
CREATE INDEX idx_maintenance_status ON maintenance_requests(status);
CREATE INDEX idx_maintenance_priority ON maintenance_requests(priority);

-- Audit log indexes
CREATE INDEX idx_audit_user ON audit_log(user_id);
CREATE INDEX idx_audit_table ON audit_log(table_name);
CREATE INDEX idx_audit_record ON audit_log(record_id);
CREATE INDEX idx_audit_created ON audit_log(created_at);

-- ============================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to all tables with updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_properties_updated_at BEFORE UPDATE ON properties
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tenants_updated_at BEFORE UPDATE ON tenants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_leases_updated_at BEFORE UPDATE ON leases
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_maintenance_updated_at BEFORE UPDATE ON maintenance_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- VIEWS FOR COMMON QUERIES
-- ============================================

-- Active leases with property and tenant details
CREATE VIEW active_leases_view AS
SELECT 
    l.id as lease_id,
    l.lease_start_date,
    l.lease_end_date,
    l.monthly_rent,
    l.status as lease_status,
    p.id as property_id,
    p.property_name,
    p.address_line1,
    p.city,
    p.state,
    t.id as tenant_id,
    t.first_name,
    t.last_name,
    t.email,
    t.phone
FROM leases l
JOIN properties p ON l.property_id = p.id
JOIN tenants t ON l.tenant_id = t.id
WHERE l.status = 'active';

-- Payment summary by property
CREATE VIEW payment_summary_by_property AS
SELECT 
    p.id as property_id,
    p.property_name,
    COUNT(pay.id) as total_payments,
    SUM(pay.amount_paid) as total_collected,
    SUM(CASE WHEN pay.status = 'late' THEN 1 ELSE 0 END) as late_payments,
    SUM(pay.late_fee) as total_late_fees
FROM properties p
LEFT JOIN payments pay ON p.id = pay.property_id
GROUP BY p.id, p.property_name;

-- Tenant payment history
CREATE VIEW tenant_payment_history AS
SELECT 
    t.id as tenant_id,
    t.first_name,
    t.last_name,
    p.property_name,
    pay.payment_date,
    pay.due_date,
    pay.amount_due,
    pay.amount_paid,
    pay.status,
    pay.late_fee
FROM tenants t
JOIN payments pay ON t.id = pay.tenant_id
JOIN properties p ON pay.property_id = p.id
ORDER BY pay.due_date DESC;
