import { Response } from 'express';
import { query } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

// GET /api/enquiries
export async function getEnquiries(req: AuthenticatedRequest, res: Response) {
  try {
    const status = req.query.status as string | undefined;
    let sql = `SELECT * FROM enquiries`;
    const params: any[] = [];
    if (status) {
      sql += ` WHERE status = ?`;
      params.push(status);
    }
    sql += ` ORDER BY created_at DESC`;
    const enquiries = await query(sql, params);
    return res.status(200).json(enquiries);
  } catch (err: any) {
    return res.status(500).json({ message: 'Error retrieving enquiries.' });
  }
}

// POST /api/enquiries
export async function createEnquiry(req: AuthenticatedRequest, res: Response) {
  try {
    const { name, phone, email, event_type, enquiry_date, expected_event_date, budget, notes } = req.body;

    if (!name || !name.trim()) return res.status(400).json({ message: 'Name is required.' });
    if (!phone || !phone.trim()) return res.status(400).json({ message: 'Phone is required.' });
    if (!enquiry_date) return res.status(400).json({ message: 'Enquiry date is required.' });

    const result: any = await query(
      `INSERT INTO enquiries (name, phone, email, event_type, enquiry_date, expected_event_date, budget, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [name.trim(), phone.trim(), email || null, event_type || null, enquiry_date, expected_event_date || null, budget || null, notes || null]
    );

    const newId = result.insertId || result[0]?.insertId;
    const newEnquiry = (await query(`SELECT * FROM enquiries WHERE id = ?`, [newId]))[0];
    return res.status(201).json({ message: 'Enquiry created successfully.', enquiry: newEnquiry });
  } catch (err: any) {
    return res.status(500).json({ message: 'Error creating enquiry.' });
  }
}

// PUT /api/enquiries/:id
export async function updateEnquiry(req: AuthenticatedRequest, res: Response) {
  try {
    const id = parseInt(req.params.id);
    const { name, phone, email, event_type, enquiry_date, expected_event_date, budget, notes, status } = req.body;

    await query(
      `UPDATE enquiries SET name=?, phone=?, email=?, event_type=?, enquiry_date=?, expected_event_date=?, budget=?, notes=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
      [name, phone, email || null, event_type || null, enquiry_date, expected_event_date || null, budget || null, notes || null, status || 'New', id]
    );

    const updated = (await query(`SELECT * FROM enquiries WHERE id = ?`, [id]))[0];
    return res.status(200).json({ message: 'Enquiry updated.', enquiry: updated });
  } catch (err: any) {
    return res.status(500).json({ message: 'Error updating enquiry.' });
  }
}

// DELETE /api/enquiries/:id
export async function deleteEnquiry(req: AuthenticatedRequest, res: Response) {
  try {
    const id = parseInt(req.params.id);
    await query(`DELETE FROM enquiries WHERE id = ?`, [id]);
    return res.status(200).json({ message: 'Enquiry deleted.' });
  } catch (err: any) {
    return res.status(500).json({ message: 'Error deleting enquiry.' });
  }
}

// POST /api/enquiries/:id/convert
export async function convertEnquiryToCustomer(req: AuthenticatedRequest, res: Response) {
  try {
    const id = parseInt(req.params.id);
    const enquiries = await query(`SELECT * FROM enquiries WHERE id = ?`, [id]);
    if (enquiries.length === 0) return res.status(404).json({ message: 'Enquiry not found.' });

    const enq = enquiries[0];
    if (enq.status === 'Converted') {
      return res.status(400).json({ message: 'This enquiry has already been converted to a customer.' });
    }

    // Create new customer from enquiry data
    const custResult: any = await query(
      `INSERT INTO customers (name, phone, email, notes) VALUES (?, ?, ?, ?)`,
      [enq.name, enq.phone, enq.email || null, `Converted from enquiry. Original notes: ${enq.notes || 'None'}`]
    );
    const customerId = custResult.insertId || custResult[0]?.insertId;

    // Mark enquiry as converted and link
    await query(
      `UPDATE enquiries SET status = 'Converted', converted_customer_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [customerId, id]
    );

    const customer = (await query(`SELECT * FROM customers WHERE id = ?`, [customerId]))[0];
    return res.status(201).json({
      message: `Enquiry converted to customer successfully!`,
      customer,
      customerId,
    });
  } catch (err: any) {
    console.error('Convert enquiry error:', err);
    return res.status(500).json({ message: 'Error converting enquiry to customer.' });
  }
}
