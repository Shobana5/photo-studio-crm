import { Response } from 'express';
import { query } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getCustomers(req: AuthenticatedRequest, res: Response) {
  try {
    const search = req.query.q ? String(req.query.q).trim() : '';

    let sql = `SELECT * FROM customers`;
    const params: any[] = [];

    if (search) {
      sql += ` WHERE name LIKE ? OR phone LIKE ? OR email LIKE ?`;
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    sql += ` ORDER BY created_at DESC`;

    const customers = await query(sql, params);
    return res.status(200).json({ customers });
  } catch (err: any) {
    console.error('Get customers error:', err);
    return res.status(500).json({ message: 'Error retrieving customers.' });
  }
}

export async function getCustomerById(req: AuthenticatedRequest, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: 'Invalid customer ID.' });

    const customers = await query(`SELECT * FROM customers WHERE id = ?`, [id]);
    if (customers.length === 0) {
      return res.status(404).json({ message: 'Customer not found.' });
    }

    const customer = customers[0];

    // Fetch customer's events
    const events = await query(
      `SELECT e.*, p.name as package_name,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE event_id = e.id) as amount_paid
       FROM events e
       LEFT JOIN packages p ON e.package_id = p.id
       WHERE e.customer_id = ?
       ORDER BY e.event_date DESC`,
      [id]
    );

    // Calculate customer payment history across events
    const paymentHistory = await query(
      `SELECT pay.*, e.event_name
       FROM payments pay
       JOIN events e ON pay.event_id = e.id
       WHERE e.customer_id = ?
       ORDER BY pay.payment_date DESC`,
      [id]
    );

    return res.status(200).json({
      customer,
      events,
      paymentHistory,
    });
  } catch (err: any) {
    console.error('Get customer detail error:', err);
    return res.status(500).json({ message: 'Error fetching customer details.' });
  }
}

export async function createCustomer(req: AuthenticatedRequest, res: Response) {
  try {
    const { name, phone, email, address, notes } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Customer name is required.' });
    }
    if (!phone || !phone.trim()) {
      return res.status(400).json({ message: 'Customer phone number is required.' });
    }

    const result = await query(
      `INSERT INTO customers (name, phone, email, address, notes) VALUES (?, ?, ?, ?, ?)`,
      [name.trim(), phone.trim(), email ? email.trim() : null, address ? address.trim() : null, notes ? notes.trim() : null]
    );

    const newCustomerId = result[0].insertId;
    const newCustomer = (await query(`SELECT * FROM customers WHERE id = ?`, [newCustomerId]))[0];

    return res.status(201).json({
      message: 'Customer created successfully.',
      customer: newCustomer,
    });
  } catch (err: any) {
    console.error('Create customer error:', err);
    return res.status(500).json({ message: 'Error creating customer.' });
  }
}

export async function updateCustomer(req: AuthenticatedRequest, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: 'Invalid customer ID.' });

    const { name, phone, email, address, notes } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Customer name is required.' });
    }
    if (!phone || !phone.trim()) {
      return res.status(400).json({ message: 'Customer phone number is required.' });
    }

    await query(
      `UPDATE customers SET name = ?, phone = ?, email = ?, address = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [name.trim(), phone.trim(), email ? email.trim() : null, address ? address.trim() : null, notes ? notes.trim() : null, id]
    );

    const updatedCustomer = (await query(`SELECT * FROM customers WHERE id = ?`, [id]))[0];

    return res.status(200).json({
      message: 'Customer updated successfully.',
      customer: updatedCustomer,
    });
  } catch (err: any) {
    console.error('Update customer error:', err);
    return res.status(500).json({ message: 'Error updating customer.' });
  }
}
