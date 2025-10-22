const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { authenticateToken, requireAdminOrManager, auditLog } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// All routes require authentication
router.use(authenticateToken);

// Get all properties
router.get('/', async (req, res) => {
  try {
    const { status, type, city, search } = req.query;
    
    let queryText = 'SELECT * FROM properties WHERE 1=1';
    const params = [];
    let paramCount = 0;

    if (status) {
      paramCount++;
      queryText += ` AND status = $${paramCount}`;
      params.push(status);
    }

    if (type) {
      paramCount++;
      queryText += ` AND property_type = $${paramCount}`;
      params.push(type);
    }

    if (city) {
      paramCount++;
      queryText += ` AND city ILIKE $${paramCount}`;
      params.push(`%${city}%`);
    }

    if (search) {
      paramCount++;
      queryText += ` AND (property_name ILIKE $${paramCount} OR address_line1 ILIKE $${paramCount})`;
      params.push(`%${search}%`);
    }

    queryText += ' ORDER BY created_at DESC';

    const result = await query(queryText, params);
    res.json({ properties: result.rows, count: result.rows.length });
  } catch (error) {
    console.error('Get properties error:', error);
    res.status(500).json({ error: 'Failed to fetch properties' });
  }
});

// Get single property
router.get('/:id', async (req, res) => {
  try {
    const result = await query('SELECT * FROM properties WHERE id = $1', [req.params.id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Property not found' });
    }

    res.json({ property: result.rows[0] });
  } catch (error) {
    console.error('Get property error:', error);
    res.status(500).json({ error: 'Failed to fetch property' });
  }
});

// Create property (admin or manager only)
router.post('/', requireAdminOrManager, [
  body('property_name').trim().notEmpty().withMessage('Property name is required'),
  body('property_type').isIn(['apartment', 'house', 'condo', 'townhouse', 'commercial', 'other']),
  body('address_line1').trim().notEmpty().withMessage('Address is required'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('state').trim().notEmpty().withMessage('State is required'),
  body('zip_code').trim().notEmpty().withMessage('Zip code is required'),
  body('rent_amount').isFloat({ min: 0 }).withMessage('Valid rent amount is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      property_name, property_type, address_line1, address_line2, city, state, zip_code,
      country, bedrooms, bathrooms, square_feet, rent_amount, security_deposit,
      status, description, amenities, parking_spaces, pet_friendly
    } = req.body;

    const result = await query(
      `INSERT INTO properties (
        property_name, property_type, address_line1, address_line2, city, state, zip_code,
        country, bedrooms, bathrooms, square_feet, rent_amount, security_deposit,
        status, description, amenities, parking_spaces, pet_friendly, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
      RETURNING *`,
      [
        property_name, property_type, address_line1, address_line2, city, state, zip_code,
        country || 'USA', bedrooms, bathrooms, square_feet, rent_amount, security_deposit,
        status || 'available', description, amenities, parking_spaces || 0, pet_friendly || false,
        req.user.id
      ]
    );

    await auditLog(req, 'CREATE', 'properties', result.rows[0].id, null, result.rows[0]);

    res.status(201).json({ 
      message: 'Property created successfully',
      property: result.rows[0] 
    });
  } catch (error) {
    console.error('Create property error:', error);
    res.status(500).json({ error: 'Failed to create property' });
  }
});

// Update property (admin or manager only)
router.put('/:id', requireAdminOrManager, async (req, res) => {
  try {
    // Get old values for audit
    const oldResult = await query('SELECT * FROM properties WHERE id = $1', [req.params.id]);
    if (oldResult.rows.length === 0) {
      return res.status(404).json({ error: 'Property not found' });
    }

    const {
      property_name, property_type, address_line1, address_line2, city, state, zip_code,
      country, bedrooms, bathrooms, square_feet, rent_amount, security_deposit,
      status, description, amenities, parking_spaces, pet_friendly
    } = req.body;

    const result = await query(
      `UPDATE properties SET
        property_name = COALESCE($1, property_name),
        property_type = COALESCE($2, property_type),
        address_line1 = COALESCE($3, address_line1),
        address_line2 = COALESCE($4, address_line2),
        city = COALESCE($5, city),
        state = COALESCE($6, state),
        zip_code = COALESCE($7, zip_code),
        country = COALESCE($8, country),
        bedrooms = COALESCE($9, bedrooms),
        bathrooms = COALESCE($10, bathrooms),
        square_feet = COALESCE($11, square_feet),
        rent_amount = COALESCE($12, rent_amount),
        security_deposit = COALESCE($13, security_deposit),
        status = COALESCE($14, status),
        description = COALESCE($15, description),
        amenities = COALESCE($16, amenities),
        parking_spaces = COALESCE($17, parking_spaces),
        pet_friendly = COALESCE($18, pet_friendly)
      WHERE id = $19
      RETURNING *`,
      [
        property_name, property_type, address_line1, address_line2, city, state, zip_code,
        country, bedrooms, bathrooms, square_feet, rent_amount, security_deposit,
        status, description, amenities, parking_spaces, pet_friendly, req.params.id
      ]
    );

    await auditLog(req, 'UPDATE', 'properties', req.params.id, oldResult.rows[0], result.rows[0]);

    res.json({ 
      message: 'Property updated successfully',
      property: result.rows[0] 
    });
  } catch (error) {
    console.error('Update property error:', error);
    res.status(500).json({ error: 'Failed to update property' });
  }
});

// Delete property (admin only)
router.delete('/:id', requireAdminOrManager, async (req, res) => {
  try {
    // Get property for audit
    const oldResult = await query('SELECT * FROM properties WHERE id = $1', [req.params.id]);
    if (oldResult.rows.length === 0) {
      return res.status(404).json({ error: 'Property not found' });
    }

    await query('DELETE FROM properties WHERE id = $1', [req.params.id]);
    await auditLog(req, 'DELETE', 'properties', req.params.id, oldResult.rows[0], null);

    res.json({ message: 'Property deleted successfully' });
  } catch (error) {
    console.error('Delete property error:', error);
    res.status(500).json({ error: 'Failed to delete property' });
  }
});

// Get property statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const stats = await query(`
      SELECT 
        COUNT(*) as total_properties,
        COUNT(*) FILTER (WHERE status = 'occupied') as occupied,
        COUNT(*) FILTER (WHERE status = 'available') as available,
        COUNT(*) FILTER (WHERE status = 'maintenance') as maintenance,
        SUM(rent_amount) FILTER (WHERE status = 'occupied') as total_monthly_rent
      FROM properties
    `);

    res.json({ stats: stats.rows[0] });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

module.exports = router;