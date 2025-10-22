const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { authenticateToken, requireAdminOrManager, auditLog } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// All routes require authentication
router.use(authenticateToken);

// Get all payments
router.get('/', async (req, res) => {
  try {
    const { status, tenant_id, property_id, start_date, end_date } = req.query;
    
    let queryText = `
      SELECT pay.*, 
             p.property_name, p.address_line1,
             t.first_name, t.last_name, t.email, t.phone,
             l.lease_start_date, l.lease_end_date
      FROM payments pay
      JOIN properties p ON pay.property_id = p.id
      JOIN tenants t ON pay.tenant_id = t.id
      JOIN leases l ON pay.lease_id = l.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (status) {
      paramCount++;
      queryText += ` AND pay.status = $${paramCount}`;
      params.push(status);
    }

    if (tenant_id) {
      paramCount++;
      queryText += ` AND pay.tenant_id = $${paramCount}`;
      params.push(tenant_id);
    }

    if (property_id) {
      paramCount++;
      queryText += ` AND pay.property_id = $${paramCount}`;
      params.push(property_id);
    }

    if (start_date) {
      paramCount++;
      queryText += ` AND pay.due_date >= $${paramCount}`;
      params.push(start_date);
    }

    if (end_date) {
      paramCount++;
      queryText += ` AND pay.due_date <= $${paramCount}`;
      params.push(end_date);
    }

    queryText += ' ORDER BY pay.due_date DESC';

    const result = await query(queryText, params);
    res.json({ payments: result.rows, count: result.rows.length });
  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
});

// Get single payment
router.get('/:id', async (req, res) => {
  try {
    const result = await query(`
      SELECT pay.*, 
             p.property_name, p.address_line1,
             t.first_name, t.last_name, t.email, t.phone
      FROM payments pay
      JOIN properties p ON pay.property_id = p.id
      JOIN tenants t ON pay.tenant_id = t.id
      WHERE pay.id = $1
    `, [req.params.id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    res.json({ payment: result.rows[0] });
  } catch (error) {
    console.error('Get payment error:', error);
    res.status(500).json({ error: 'Failed to fetch payment' });
  }
});

// Create payment (admin or manager only)
router.post('/', requireAdminOrManager, [
  body('lease_id').notEmpty().withMessage('Lease ID is required'),
  body('due_date').isISO8601().withMessage('Valid due date is required'),
  body('amount_due').isFloat({ min: 0 }).withMessage('Valid amount is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      lease_id, payment_date, due_date, amount_due, amount_paid,
      late_fee, payment_method, status, transaction_id, notes
    } = req.body;

    // Verify lease exists and get tenant/property info
    const leaseCheck = await query(
      'SELECT tenant_id, property_id FROM leases WHERE id = $1',
      [lease_id]
    );

    if (leaseCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Lease not found' });
    }

    const { tenant_id, property_id } = leaseCheck.rows[0];

    const result = await query(
      `INSERT INTO payments (
        lease_id, tenant_id, property_id, payment_date, due_date,
        amount_due, amount_paid, late_fee, payment_method, status,
        transaction_id, notes, recorded_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *`,
      [
        lease_id, tenant_id, property_id, payment_date, due_date,
        amount_due, amount_paid || 0, late_fee || 0, payment_method,
        status || 'pending', transaction_id, notes, req.user.id
      ]
    );

    await auditLog(req, 'CREATE', 'payments', result.rows[0].id, null, result.rows[0]);

    res.status(201).json({ 
      message: 'Payment created successfully',
      payment: result.rows[0] 
    });
  } catch (error) {
    console.error('Create payment error:', error);
    res.status(500).json({ error: 'Failed to create payment' });
  }
});

// Update payment (admin or manager only)
router.put('/:id', requireAdminOrManager, async (req, res) => {
  try {
    // Get old values for audit
    const oldResult = await query('SELECT * FROM payments WHERE id = $1', [req.params.id]);
    if (oldResult.rows.length === 0) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    const {
      payment_date, due_date, amount_due, amount_paid, late_fee,
      payment_method, status, transaction_id, notes
    } = req.body;

    const result = await query(
      `UPDATE payments SET
        payment_date = COALESCE($1, payment_date),
        due_date = COALESCE($2, due_date),
        amount_due = COALESCE($3, amount_due),
        amount_paid = COALESCE($4, amount_paid),
        late_fee = COALESCE($5, late_fee),
        payment_method = COALESCE($6, payment_method),
        status = COALESCE($7, status),
        transaction_id = COALESCE($8, transaction_id),
        notes = COALESCE($9, notes)
      WHERE id = $10
      RETURNING *`,
      [
        payment_date, due_date, amount_due, amount_paid, late_fee,
        payment_method, status, transaction_id, notes, req.params.id
      ]
    );

    await auditLog(req, 'UPDATE', 'payments', req.params.id, oldResult.rows[0], result.rows[0]);

    res.json({ 
      message: 'Payment updated successfully',
      payment: result.rows[0] 
    });
  } catch (error) {
    console.error('Update payment error:', error);
    res.status(500).json({ error: 'Failed to update payment' });
  }
});

// Record payment (admin or manager only)
router.post('/:id/record', requireAdminOrManager, [
  body('amount_paid').isFloat({ min: 0 }).withMessage('Valid payment amount is required'),
  body('payment_method').isIn(['cash', 'check', 'bank_transfer', 'credit_card', 'online', 'other'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { amount_paid, payment_method, transaction_id, notes } = req.body;

    // Get current payment
    const oldResult = await query('SELECT * FROM payments WHERE id = $1', [req.params.id]);
    if (oldResult.rows.length === 0) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    const payment = oldResult.rows[0];
    const totalPaid = parseFloat(payment.amount_paid) + parseFloat(amount_paid);
    const amountDue = parseFloat(payment.amount_due);

    let newStatus = 'partial';
    if (totalPaid >= amountDue) {
      newStatus = 'paid';
    }

    const result = await query(
      `UPDATE payments SET
        amount_paid = $1,
        payment_date = COALESCE(payment_date, CURRENT_DATE),
        payment_method = $2,
        transaction_id = COALESCE($3, transaction_id),
        notes = COALESCE($4, notes),
        status = $5
      WHERE id = $6
      RETURNING *`,
      [totalPaid, payment_method, transaction_id, notes, newStatus, req.params.id]
    );

    await auditLog(req, 'RECORD_PAYMENT', 'payments', req.params.id, oldResult.rows[0], result.rows[0]);

    res.json({ 
      message: 'Payment recorded successfully',
      payment: result.rows[0] 
    });
  } catch (error) {
    console.error('Record payment error:', error);
    res.status(500).json({ error: 'Failed to record payment' });
  }
});

// Delete payment (admin or manager only)
router.delete('/:id', requireAdminOrManager, async (req, res) => {
  try {
    // Get payment for audit
    const oldResult = await query('SELECT * FROM payments WHERE id = $1', [req.params.id]);
    if (oldResult.rows.length === 0) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    await query('DELETE FROM payments WHERE id = $1', [req.params.id]);
    await auditLog(req, 'DELETE', 'payments', req.params.id, oldResult.rows[0], null);

    res.json({ message: 'Payment deleted successfully' });
  } catch (error) {
    console.error('Delete payment error:', error);
    res.status(500).json({ error: 'Failed to delete payment' });
  }
});

// Get overdue payments
router.get('/alerts/overdue', async (req, res) => {
  try {
    const result = await query(`
      SELECT pay.*, 
             p.property_name, p.address_line1,
             t.first_name, t.last_name, t.email, t.phone
      FROM payments pay
      JOIN properties p ON pay.property_id = p.id
      JOIN tenants t ON pay.tenant_id = t.id
      WHERE pay.status IN ('pending', 'late')
      AND pay.due_date < CURRENT_DATE
      ORDER BY pay.due_date ASC
    `);

    res.json({ overdue_payments: result.rows, count: result.rows.length });
  } catch (error) {
    console.error('Get overdue payments error:', error);
    res.status(500).json({ error: 'Failed to fetch overdue payments' });
  }
});

// Get payment statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const stats = await query(`
      SELECT 
        COUNT(*) as total_payments,
        COUNT(*) FILTER (WHERE status = 'paid') as paid,
        COUNT(*) FILTER (WHERE status = 'pending') as pending,
        COUNT(*) FILTER (WHERE status = 'late') as late,
        SUM(amount_paid) as total_collected,
        SUM(amount_due - amount_paid) FILTER (WHERE status != 'paid') as outstanding,
        SUM(late_fee) as total_late_fees
      FROM payments
    `);

    // Get monthly revenue
    const monthlyRevenue = await query(`
      SELECT 
        DATE_TRUNC('month', payment_date) as month,
        SUM(amount_paid) as revenue
      FROM payments
      WHERE payment_date IS NOT NULL
      AND payment_date >= CURRENT_DATE - INTERVAL '12 months'
      GROUP BY DATE_TRUNC('month', payment_date)
      ORDER BY month DESC
    `);

    res.json({ 
      stats: stats.rows[0],
      monthly_revenue: monthlyRevenue.rows
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

module.exports = router;