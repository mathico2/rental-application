const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function initializeDatabase() {
    const pool = new Pool({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        database: process.env.DB_NAME || 'rental_management',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD,
    });

    try {
        console.log('🔄 Connecting to PostgreSQL database...');

        // Check for users table existence
        const checkTableQuery = `
            SELECT EXISTS (
                SELECT 1 
                FROM information_schema.tables 
                WHERE table_name = 'users'
            );
        `;
        const { rows } = await pool.query(checkTableQuery);
        const tableExists = rows[0].exists;

        if (tableExists) {
            console.warn('⚠️ Users table already exists. Skipping creation.');
        } else {
            console.log('📋 Creating database schema...');
            const schemaSQL = fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8');
            await pool.query(schemaSQL);
            console.log('✓ Schema created successfully');
        }

        // Read and execute seed data
        console.log('🌱 Seeding database with sample data...');
        const seedSQL = fs.readFileSync(path.join(__dirname, '../database/seed-data.sql'), 'utf8');
        await pool.query(seedSQL);
        console.log('✓ Sample data inserted successfully');

        console.log('\n✅ Database initialization completed!');
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

initializeDatabase();
