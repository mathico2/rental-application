const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { authenticateToken, requireAdminOrManager, auditLog } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// All routes require authentication
router.use(authenticateToken);

// Get all leases
router.get('/', async (req, res) => {
  try {
    const { status, property_id, tenant_id } = req.query;
    
    let queryText = `
      SELECT l.*, 
             p.property_name, p.address_line1, p.city, p.state,
             t.first_name, t.last_name, t.email, t.phone
      FROM leases l
      JOIN properties p ON l.property_id = p.id
      JOIN tenants t ON l.tenant_id = t.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (status) {
      paramCount++;
      queryText += ` AND l.status = $${paramCount}`;
      params.push(status);
    }

    if (property_id) {
      paramCount++;
      queryText += ` AND l.property_id = $${paramCount}`;
      params.push(property_id);
    }

    if (tenant_id) {
      paramCount++;
      queryText += ` AND l.tenant_id = $${paramCount}`;
      params.push(tenant_id);
    }

    queryText += ' ORDER BY l.lease_start_date DESC';

    const result = await query(queryText, params);
    res.json({ leases: result.rows, count: result.rows.length });
  } catch (error) {
    console.error('Get leases error:', error);
    res.status(500).json({ error: 'Failed to fetch leases' });
  }
});

// Get single lease
router.get('/:id', async (req, res) => {
  try {
    const result = await query(`
      SELECT l.*, 
             p.property_name, p.address_line1, p.city, p.state, p.property_type,
             t.first_name, t.last_name, t.email, t.phone
      FROM leases l
      JOIN properties p ON l.property_id = p.id
      JOIN tenants t ON l.tenant_id = t.id
      WHERE l.id = $1
    `, [req.params.id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Lease not found' });
    }

    res.json({ lease: result.rows[0] });
  } catch (error) {
    console.error('Get lease error:', error);
    res.status(500).json({ error: 'Failed to fetch lease' });
  }
});

// Create lease (admin or manager only)
router.post('/', requireAdminOrManager, [
  body('property_id').notEmpty().withMessage('Property ID is required'),
  body('tenant_id').notEmpty().withMessage('Tenant ID is required'),
  body('lease_start_date').isISO8601().withMessage('Valid start date is required'),
  body('lease_end_date').isISO8601().withMessage('Valid end date is required'),
  body('monthly_rent').isFloat({ min: 0 }).withMessage('Valid monthly rent is required'),
  body('security_deposit').isFloat({ min: 0 }).withMessage('Valid security deposit is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      property_id, tenant_id, lease_start_date, lease_end_date,
      monthly_rent, security_deposit, rent_due_day, status,
      lease_terms, special_conditions, auto_renew, notice_period_days,
      late_fee_amount, late_fee_grace_days
    } = req.body;

    // Verify property exists and is available
    const propertyCheck = await query(
      'SELECT status FROM properties WHERE id = $1',
      [property_id]
    );

    if (propertyCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Property not found' });
    }

    // Verify tenant exists
    const tenantCheck = await query(
      'SELECT id FROM tenants WHERE id = $1',
      [tenant_id]
    );

    if (tenantCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    // Check for overlapping leases on the same property
    const overlapCheck = await query(`
      SELECT id FROM leases 
      WHERE property_id = $1 
      AND status IN ('active', 'pending')
      AND (
        (lease_start_date <= $2 AND lease_end_date >= $2)
        OR (lease_start_date <= $3 AND lease_end_date >= $3)
        OR (lease_start_date >= $2 AND lease_end_date <= $3)
      )
    `, [property_id, lease_start_date, lease_end_date]);

    if (overlapCheck.rows.length > 0) {
      return res.status(400).json({ 
        error: 'Property has overlapping lease dates. Please check existing leases.' 
      });
    }

    const result = await query(
      `INSERT INTO leases (
        property_id, tenant_id, lease_start_date, lease_end_date,
        monthly_rent, security_deposit, rent_due_day, status,
        lease_terms, special_conditions, auto_renew, notice_period_days,
        late_fee_amount, late_fee_grace_days, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *`,
      [
        property_id, tenant_id, lease_start_date, lease_end_date,
        monthly_rent, security_deposit, rent_due_day || 1, status || 'pending',
        lease_terms, special_conditions, auto_renew || false, notice_period_days || 30,
        late_fee_amount, late_fee_grace_days || 5, req.user.id
      ]
    );

    // Update property status to occupied if lease is active
    if (status === 'active') {
      await query(
        'UPDATE properties SET status = $1 WHERE id = $2',
        ['occupied', property_id]
      );
    }

    // Update tenant status to active
    await query(
      'UPDATE tenants SET status = $1 WHERE id = $2',
      ['active', tenant_id]
    );

    await auditLog(req, 'CREATE', 'leases', result.rows[0].id, null, result.rows[0]);

    res.status(201).json({ 
      message: 'Lease created successfully',
      lease: result.rows[0] 
    });
  } catch (error) {
    console.error('Create lease error:', error);
    res.status(500).json({ error: 'Failed to create lease' });
  }
});

// Update lease (admin or manager only)
router.put('/:id', requireAdminOrManager, async (req, res) => {
  try {
    // Get old values for audit
    const oldResult = await query('SELECT * FROM leases WHERE id = $1', [req.params.id]);
    if (oldResult.rows.length === 0) {
      return res.status(404).json({ error: 'Lease not found' });
    }

    const {
      lease_start_date, lease_end_date, monthly_rent, security_deposit,
      rent_due_day, status, lease_terms, special_conditions,
      auto_renew, notice_period_days, late_fee_amount, late_fee_grace_days
    } = req.body;

    const result = await query(
      `UPDATE leases SET
        lease_start_date = COALESCE($1, lease_start_date),
        lease_end_date = COALESCE($2, lease_end_date),
        monthly_rent = COALESCE($3, monthly_rent),
        security_deposit = COALESCE($4, security_deposit),
        rent_due_day = COALESCE($5, rent_due_day),
        status = COALESCE($6, status),
        lease_terms = COALESCE($7, lease_terms),
        special_conditions = COALESCE($8, special_conditions),
        auto_renew = COALESCE($9, auto_renew),
        notice_period_days = COALESCE($10, notice_period_days),
        late_fee_amount = COALESCE($11, late_fee_amount),
        late_fee_grace_days = COALESCE($12, late_fee_grace_days)
      WHERE id = $13
      RETURNING *`,
      [
        lease_start_date, lease_end_date, monthly_rent, security_deposit,
        rent_due_day, status, lease_terms, special_conditions,
        auto_renew, notice_period_days, late_fee_amount, late_fee_grace_days,
        req.params.id
      ]
    );

    // Update property status based on lease status
    if (status === 'terminated' || status === 'expired') {
      await query(
        'UPDATE properties SET status = $1 WHERE id = $2',
        ['available', oldResult.rows[0].property_id]
      );
    } else if (status === 'active') {
      await query(
        'UPDATE properties SET status = $1 WHERE id = $2',
        ['occupied', oldResult.rows[0].property_id]
      );
    }

    await auditLog(req, 'UPDATE', 'leases', req.params.id, oldResult.rows[0], result.rows[0]);

    res.json({ 
      message: 'Lease updated successfully',
      lease: result.rows[0] 
    });
  } catch (error) {
    console.error('Update lease error:', error);
    res.status(500).json({ error: 'Failed to update lease' });
  }
});

// Delete lease (admin or manager only)
router.delete('/:id', requireAdminOrManager, async (req, res) => {
  try {
    // Get lease for audit
    const oldResult = await query('SELECT * FROM leases WHERE id = $1', [req.params.id]);
    if (oldResult.rows.length === 0) {
      return res.status(404).json({ error: 'Lease not found' });
    }

    await query('DELETE FROM leases WHERE id = $1', [req.params.id]);
    
    // Update property status to available
    await query(
      'UPDATE properties SET status = $1 WHERE id = $2',
      ['available', oldResult.rows[0].property_id]
    );

    await auditLog(req, 'DELETE', 'leases', req.params.id, oldResult.rows[0], null);

    res.json({ message: 'Lease deleted successfully' });
  } catch (error) {
    console.error('Delete lease error:', error);
    res.status(500).json({ error: 'Failed to delete lease' });
  }
});

// Get expiring leases (within next 60 days)
router.get('/alerts/expiring', async (req, res) => {
  try {
    const result = await query(`
      SELECT l.*, 
             p.property_name, p.address_line1,
             t.first_name, t.last_name, t.email, t.phone
      FROM leases l
      JOIN properties p ON l.property_id = p.id
      JOIN tenants t ON l.tenant_id = t.id
      WHERE l.status = 'active'
      AND l.lease_end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '60 days'
      ORDER BY l.lease_end_date ASC
    `);

    res.json({ expiring_leases: result.rows, count: result.rows.length });
  } catch (error) {
    console.error('Get expiring leases error:', error);
    res.status(500).json({ error: 'Failed to fetch expiring leases' });
  }
});

// Get lease statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const stats = await query(`
      SELECT 
        COUNT(*) as total_leases,
        COUNT(*) FILTER (WHERE status = 'active') as active,
        COUNT(*) FILTER (WHERE status = 'pending') as pending,
        COUNT(*) FILTER (WHERE status = 'expired') as expired,
        COUNT(*) FILTER (WHERE status = 'terminated') as terminated,
        SUM(monthly_rent) FILTER (WHERE status = 'active') as total_monthly_revenue
      FROM leases
    `);

    res.json({ stats: stats.rows[0] });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

module.exports = router;