const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { authenticateToken, requireAdminOrManager, auditLog } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// All routes require authentication
router.use(authenticateToken);

// Get all maintenance requests
router.get('/', async (req, res) => {
  try {
    const { status, priority, property_id } = req.query;
    
    let queryText = `
      SELECT mr.*, 
             p.property_name, p.address_line1, p.city, p.state,
             t.first_name, t.last_name, t.phone
      FROM maintenance_requests mr
      JOIN properties p ON mr.property_id = p.id
      LEFT JOIN tenants t ON mr.tenant_id = t.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (status) {
      paramCount++;
      queryText += ` AND mr.status = $${paramCount}`;
      params.push(status);
    }

    if (priority) {
      paramCount++;
      queryText += ` AND mr.priority = $${paramCount}`;
      params.push(priority);
    }

    if (property_id) {
      paramCount++;
      queryText += ` AND mr.property_id = $${paramCount}`;
      params.push(property_id);
    }

    queryText += ' ORDER BY mr.reported_date DESC';

    const result = await query(queryText, params);
    res.json({ maintenance_requests: result.rows, count: result.rows.length });
  } catch (error) {
    console.error('Get maintenance requests error:', error);
    res.status(500).json({ error: 'Failed to fetch maintenance requests' });
  }
});

// Get single maintenance request
router.get('/:id', async (req, res) => {
  try {
    const result = await query(`
      SELECT mr.*, 
             p.property_name, p.address_line1, p.city, p.state,
             t.first_name, t.last_name, t.phone, t.email
      FROM maintenance_requests mr
      JOIN properties p ON mr.property_id = p.id
      LEFT JOIN tenants t ON mr.tenant_id = t.id
      WHERE mr.id = $1
    `, [req.params.id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Maintenance request not found' });
    }

    res.json({ maintenance_request: result.rows[0] });
  } catch (error) {
    console.error('Get maintenance request error:', error);
    res.status(500).json({ error: 'Failed to fetch maintenance request' });
  }
});

// Create maintenance request (admin or manager only)
router.post('/', requireAdminOrManager, [
  body('property_id').notEmpty().withMessage('Property ID is required'),
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('priority').isIn(['low', 'medium', 'high', 'emergency']).withMessage('Valid priority is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      property_id, tenant_id, title, description, priority, status,
      scheduled_date, estimated_cost, assigned_to, notes
    } = req.body;

    // Verify property exists
    const propertyCheck = await query(
      'SELECT id FROM properties WHERE id = $1',
      [property_id]
    );

    if (propertyCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Property not found' });
    }

    const result = await query(
      `INSERT INTO maintenance_requests (
        property_id, tenant_id, title, description, priority, status,
        scheduled_date, estimated_cost, assigned_to, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *`,
      [
        property_id, tenant_id, title, description, priority, status || 'open',
        scheduled_date, estimated_cost, assigned_to, notes
      ]
    );

    await auditLog(req, 'CREATE', 'maintenance_requests', result.rows[0].id, null, result.rows[0]);

    res.status(201).json({ 
      message: 'Maintenance request created successfully',
      maintenance_request: result.rows[0] 
    });
  } catch (error) {
    console.error('Create maintenance request error:', error);
    res.status(500).json({ error: 'Failed to create maintenance request' });
  }
});

// Update maintenance request (admin or manager only)
router.put('/:id', requireAdminOrManager, async (req, res) => {
  try {
    // Get old values for audit
    const oldResult = await query('SELECT * FROM maintenance_requests WHERE id = $1', [req.params.id]);
    if (oldResult.rows.length === 0) {
      return res.status(404).json({ error: 'Maintenance request not found' });
    }

    const {
      title, description, priority, status, scheduled_date,
      completed_date, estimated_cost, actual_cost, assigned_to, notes
    } = req.body;

    const result = await query(
      `UPDATE maintenance_requests SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        priority = COALESCE($3, priority),
        status = COALESCE($4, status),
        scheduled_date = COALESCE($5, scheduled_date),
        completed_date = COALESCE($6, completed_date),
        estimated_cost = COALESCE($7, estimated_cost),
        actual_cost = COALESCE($8, actual_cost),
        assigned_to = COALESCE($9, assigned_to),
        notes = COALESCE($10, notes)
      WHERE id = $11
      RETURNING *`,
      [
        title, description, priority, status, scheduled_date,
        completed_date, estimated_cost, actual_cost, assigned_to, notes,
        req.params.id
      ]
    );

    await auditLog(req, 'UPDATE', 'maintenance_requests', req.params.id, oldResult.rows[0], result.rows[0]);

    res.json({ 
      message: 'Maintenance request updated successfully',
      maintenance_request: result.rows[0] 
    });
  } catch (error) {
    console.error('Update maintenance request error:', error);
    res.status(500).json({ error: 'Failed to update maintenance request' });
  }
});

// Delete maintenance request (admin or manager only)
router.delete('/:id', requireAdminOrManager, async (req, res) => {
  try {
    // Get request for audit
    const oldResult = await query('SELECT * FROM maintenance_requests WHERE id = $1', [req.params.id]);
    if (oldResult.rows.length === 0) {
      return res.status(404).json({ error: 'Maintenance request not found' });
    }

    await query('DELETE FROM maintenance_requests WHERE id = $1', [req.params.id]);
    await auditLog(req, 'DELETE', 'maintenance_requests', req.params.id, oldResult.rows[0], null);

    res.json({ message: 'Maintenance request deleted successfully' });
  } catch (error) {
    console.error('Delete maintenance request error:', error);
    res.status(500).json({ error: 'Failed to delete maintenance request' });
  }
});

// Get open maintenance requests
router.get('/alerts/open', async (req, res) => {
  try {
    const result = await query(`
      SELECT mr.*, 
             p.property_name, p.address_line1,
             t.first_name, t.last_name, t.phone
      FROM maintenance_requests mr
      JOIN properties p ON mr.property_id = p.id
      LEFT JOIN tenants t ON mr.tenant_id = t.id
      WHERE mr.status IN ('open', 'in_progress')
      ORDER BY 
        CASE mr.priority
          WHEN 'emergency' THEN 1
          WHEN 'high' THEN 2
          WHEN 'medium' THEN 3
          WHEN 'low' THEN 4
        END,
        mr.reported_date ASC
    `);

    res.json({ open_requests: result.rows, count: result.rows.length });
  } catch (error) {
    console.error('Get open requests error:', error);
    res.status(500).json({ error: 'Failed to fetch open requests' });
  }
});

// Get maintenance statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const stats = await query(`
      SELECT 
        COUNT(*) as total_requests,
        COUNT(*) FILTER (WHERE status = 'open') as open,
        COUNT(*) FILTER (WHERE status = 'in_progress') as in_progress,
        COUNT(*) FILTER (WHERE status = 'completed') as completed,
        COUNT(*) FILTER (WHERE priority = 'emergency') as emergency,
        SUM(actual_cost) FILTER (WHERE status = 'completed') as total_cost
      FROM maintenance_requests
    `);

    res.json({ stats: stats.rows[0] });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

module.exports = router;