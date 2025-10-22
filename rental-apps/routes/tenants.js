const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { authenticateToken, requireAdmin, requireAdminOrManager, auditLog } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// All routes require authentication
router.use(authenticateToken);

// Get all tenants
router.get('/', async (req, res) => {
  try {
    const { status, search } = req.query;
    
    let queryText = 'SELECT * FROM tenants WHERE 1=1';
    const params = [];
    let paramCount = 0;

    if (status) {
      paramCount++;
      queryText += ` AND status = $${paramCount}`;
      params.push(status);
    }

    if (search) {
      paramCount++;
      queryText += ` AND (first_name ILIKE $${paramCount} OR last_name ILIKE $${paramCount} OR email ILIKE $${paramCount} OR phone ILIKE $${paramCount})`;
      params.push(`%${search}%`);
    }

    queryText += ' ORDER BY created_at DESC';

    const result = await query(queryText, params);
    res.json({ tenants: result.rows, count: result.rows.length });
  } catch (error) {
    console.error('Get tenants error:', error);
    res.status(500).json({ error: 'Failed to fetch tenants' });
  }
});

// Get single tenant
router.get('/:id', async (req, res) => {
  try {
    const result = await query('SELECT * FROM tenants WHERE id = $1', [req.params.id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    res.json({ tenant: result.rows[0] });
  } catch (error) {
    console.error('Get tenant error:', error);
    res.status(500).json({ error: 'Failed to fetch tenant' });
  }
});

// Get tenant with lease and payment history
router.get('/:id/details', async (req, res) => {
  try {
    // Get tenant info
    const tenantResult = await query('SELECT * FROM tenants WHERE id = $1', [req.params.id]);
    
    if (tenantResult.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    // Get active leases
    const leasesResult = await query(`
      SELECT l.*, p.property_name, p.address_line1, p.city, p.state
      FROM leases l
      JOIN properties p ON l.property_id = p.id
      WHERE l.tenant_id = $1
      ORDER BY l.lease_start_date DESC
    `, [req.params.id]);

    // Get payment history
    const paymentsResult = await query(`
      SELECT pay.*, p.property_name
      FROM payments pay
      JOIN properties p ON pay.property_id = p.id
      WHERE pay.tenant_id = $1
      ORDER BY pay.due_date DESC
      LIMIT 12
    `, [req.params.id]);

    res.json({
      tenant: tenantResult.rows[0],
      leases: leasesResult.rows,
      payments: paymentsResult.rows
    });
  } catch (error) {
    console.error('Get tenant details error:', error);
    res.status(500).json({ error: 'Failed to fetch tenant details' });
  }
});

// Create tenant (admin or manager only)
router.post('/', requireAdminOrManager, [
  body('first_name').trim().notEmpty().withMessage('First name is required'),
  body('last_name').trim().notEmpty().withMessage('Last name is required'),
  body('phone').trim().notEmpty().withMessage('Phone is required'),
  body('email').optional().isEmail().withMessage('Valid email is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      first_name, last_name, email, phone, alternate_phone, date_of_birth,
      ssn_last4, emergency_contact_name, emergency_contact_phone,
      employer, employer_phone, monthly_income, status, notes
    } = req.body;

    const result = await query(
      `INSERT INTO tenants (
        first_name, last_name, email, phone, alternate_phone, date_of_birth,
        ssn_last4, emergency_contact_name, emergency_contact_phone,
        employer, employer_phone, monthly_income, status, notes, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *`,
      [
        first_name, last_name, email, phone, alternate_phone, date_of_birth,
        ssn_last4, emergency_contact_name, emergency_contact_phone,
        employer, employer_phone, monthly_income, status || 'pending', notes,
        req.user.id
      ]
    );

    await auditLog(req, 'CREATE', 'tenants', result.rows[0].id, null, result.rows[0]);

    res.status(201).json({ 
      message: 'Tenant created successfully',
      tenant: result.rows[0] 
    });
  } catch (error) {
    console.error('Create tenant error:', error);
    res.status(500).json({ error: 'Failed to create tenant' });
  }
});

// Update tenant (ADMIN ONLY - full edit privileges)
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    // Get old values for audit
    const oldResult = await query('SELECT * FROM tenants WHERE id = $1', [req.params.id]);
    if (oldResult.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    const {
      first_name, last_name, email, phone, alternate_phone, date_of_birth,
      ssn_last4, emergency_contact_name, emergency_contact_phone,
      employer, employer_phone, monthly_income, status, notes
    } = req.body;

    const result = await query(
      `UPDATE tenants SET
        first_name = COALESCE($1, first_name),
        last_name = COALESCE($2, last_name),
        email = COALESCE($3, email),
        phone = COALESCE($4, phone),
        alternate_phone = COALESCE($5, alternate_phone),
        date_of_birth = COALESCE($6, date_of_birth),
        ssn_last4 = COALESCE($7, ssn_last4),
        emergency_contact_name = COALESCE($8, emergency_contact_name),
        emergency_contact_phone = COALESCE($9, emergency_contact_phone),
        employer = COALESCE($10, employer),
        employer_phone = COALESCE($11, employer_phone),
        monthly_income = COALESCE($12, monthly_income),
        status = COALESCE($13, status),
        notes = COALESCE($14, notes)
      WHERE id = $15
      RETURNING *`,
      [
        first_name, last_name, email, phone, alternate_phone, date_of_birth,
        ssn_last4, emergency_contact_name, emergency_contact_phone,
        employer, employer_phone, monthly_income, status, notes, req.params.id
      ]
    );

    // Log the edit in audit trail
    await auditLog(req, 'UPDATE', 'tenants', req.params.id, oldResult.rows[0], result.rows[0]);

    res.json({ 
      message: 'Tenant updated successfully',
      tenant: result.rows[0] 
    });
  } catch (error) {
    console.error('Update tenant error:', error);
    res.status(500).json({ error: 'Failed to update tenant' });
  }
});

// Delete tenant (admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    // Check if tenant has active leases
    const leaseCheck = await query(
      'SELECT COUNT(*) as count FROM leases WHERE tenant_id = $1 AND status = $2',
      [req.params.id, 'active']
    );

    if (parseInt(leaseCheck.rows[0].count) > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete tenant with active leases. Please terminate leases first.' 
      });
    }

    // Get tenant for audit
    const oldResult = await query('SELECT * FROM tenants WHERE id = $1', [req.params.id]);
    if (oldResult.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    await query('DELETE FROM tenants WHERE id = $1', [req.params.id]);
    await auditLog(req, 'DELETE', 'tenants', req.params.id, oldResult.rows[0], null);

    res.json({ message: 'Tenant deleted successfully' });
  } catch (error) {
    console.error('Delete tenant error:', error);
    res.status(500).json({ error: 'Failed to delete tenant' });
  }
});

// Get tenant statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const stats = await query(`
      SELECT 
        COUNT(*) as total_tenants,
        COUNT(*) FILTER (WHERE status = 'active') as active,
        COUNT(*) FILTER (WHERE status = 'pending') as pending,
        COUNT(*) FILTER (WHERE status = 'inactive') as inactive
      FROM tenants
    `);

    res.json({ stats: stats.rows[0] });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// Get tenant audit history (admin only)
router.get('/:id/audit-log', requireAdmin, async (req, res) => {
  try {
    const result = await query(`
      SELECT al.*, u.username, u.full_name
      FROM audit_log al
      LEFT JOIN users u ON al.user_id = u.id
      WHERE al.table_name = 'tenants' AND al.record_id = $1
      ORDER BY al.created_at DESC
    `, [req.params.id]);

    res.json({ audit_log: result.rows });
  } catch (error) {
    console.error('Get audit log error:', error);
    res.status(500).json({ error: 'Failed to fetch audit log' });
  }
});

module.exports = router;