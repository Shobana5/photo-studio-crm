import { Response } from 'express';
import { query } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';
import {
  createEventWithValidation,
  addPaymentToEvent,
  updateDeliveryDateWithReason,
  checkEventConflict,
} from '../services/eventService';

export async function getEvents(req: AuthenticatedRequest, res: Response) {
  try {
    const search = req.query.q ? String(req.query.q).trim() : '';
    const status = req.query.status ? String(req.query.status).trim() : '';
    const paymentStatus = req.query.paymentStatus ? String(req.query.paymentStatus).trim() : '';
    const eventType = req.query.eventType ? String(req.query.eventType).trim() : '';

    let sql = `
      SELECT e.*, c.name as customer_name, c.phone as customer_phone, c.email as customer_email, p.name as package_name,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE event_id = e.id) as amount_paid
      FROM events e
      JOIN customers c ON e.customer_id = c.id
      LEFT JOIN packages p ON e.package_id = p.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (search) {
      // Search customer name, phone, event name, event ID
      const term = `%${search}%`;
      sql += ` AND (c.name LIKE ? OR c.phone LIKE ? OR e.event_name LIKE ? OR CAST(e.id AS CHAR) = ?)`;
      params.push(term, term, term, search);
    }

    if (status) {
      sql += ` AND e.status = ?`;
      params.push(status);
    }

    if (eventType) {
      sql += ` AND e.event_type = ?`;
      params.push(eventType);
    }

    sql += ` ORDER BY e.event_date DESC`;

    const rawEvents = await query(sql, params);
    const todayStr = new Date().toISOString().split('T')[0];

    const events = rawEvents.map((ev) => {
      const total = parseFloat(ev.total_amount || 0);
      const paid = parseFloat(ev.amount_paid || 0);
      const balance = Math.max(0, total - paid);

      let computedPaymentStatus = 'Pending';
      if (paid >= total && total > 0) {
        computedPaymentStatus = 'Fully Paid';
      } else if (paid > 0 && paid < total) {
        computedPaymentStatus = 'Partially Paid';
      } else if (paid === 0 && ev.event_date < todayStr && total > 0) {
        computedPaymentStatus = 'Overdue';
      }

      return {
        ...ev,
        total_amount: total,
        amount_paid: paid,
        balance,
        payment_status: computedPaymentStatus,
      };
    });

    // Apply paymentStatus filter in memory if specified
    const filteredEvents = paymentStatus
      ? events.filter((ev) => ev.payment_status.toLowerCase() === paymentStatus.toLowerCase())
      : events;

    return res.status(200).json({ events: filteredEvents });
  } catch (err: any) {
    console.error('Get events error:', err);
    return res.status(500).json({ message: 'Error retrieving events.' });
  }
}

export async function getEventById(req: AuthenticatedRequest, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: 'Invalid event ID.' });

    const sql = `
      SELECT e.*, c.name as customer_name, c.phone as customer_phone, c.email as customer_email, c.address as customer_address, c.notes as customer_notes,
        p.name as package_name, p.price as package_price, p.description as package_description, p.included_services as package_services
      FROM events e
      JOIN customers c ON e.customer_id = c.id
      LEFT JOIN packages p ON e.package_id = p.id
      WHERE e.id = ?
    `;

    const events = await query(sql, [id]);
    if (events.length === 0) {
      return res.status(404).json({ message: 'Event booking not found.' });
    }

    const event = events[0];

    // Payments history
    const payments = await query(`SELECT * FROM payments WHERE event_id = ? ORDER BY payment_date DESC, id DESC`, [id]);
    const totalPaid = payments.reduce((sum: number, p: any) => sum + parseFloat(p.amount), 0);
    const totalAmount = parseFloat(event.total_amount);
    const balance = Math.max(0, totalAmount - totalPaid);

    const todayStr = new Date().toISOString().split('T')[0];
    let computedPaymentStatus = 'Pending';
    if (totalPaid >= totalAmount && totalAmount > 0) {
      computedPaymentStatus = 'Fully Paid';
    } else if (totalPaid > 0 && totalPaid < totalAmount) {
      computedPaymentStatus = 'Partially Paid';
    } else if (totalPaid === 0 && event.event_date < todayStr && totalAmount > 0) {
      computedPaymentStatus = 'Overdue';
    }

    // Delivery history
    const deliveryHistory = await query(
      `SELECT * FROM delivery_date_history WHERE event_id = ? ORDER BY changed_at DESC`,
      [id]
    );

    return res.status(200).json({
      event: {
        ...event,
        total_amount: totalAmount,
        amount_paid: totalPaid,
        balance,
        payment_status: computedPaymentStatus,
      },
      payments,
      deliveryHistory,
    });
  } catch (err: any) {
    console.error('Get event detail error:', err);
    return res.status(500).json({ message: 'Error retrieving event details.' });
  }
}

export async function createEvent(req: AuthenticatedRequest, res: Response) {
  try {
    const eventId = await createEventWithValidation(req.body);
    const events = await query(`SELECT * FROM events WHERE id = ?`, [eventId]);
    return res.status(201).json({
      message: 'Event booking created successfully.',
      eventId,
      event: events[0],
    });
  } catch (err: any) {
    console.error('Create event error:', err.message);
    if (err.hasConflict) {
      return res.status(409).json({
        message: err.message,
        hasConflict: true,
        conflicts: err.conflicts,
      });
    }
    return res.status(400).json({ message: err.message || 'Failed to create event booking.' });
  }
}

export async function updateEvent(req: AuthenticatedRequest, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: 'Invalid event ID.' });

    const {
      event_name,
      event_type,
      event_date,
      start_time,
      end_time,
      location,
      number_of_days,
      total_amount,
      status,
      notes,
      package_id,
    } = req.body;

    if (total_amount !== undefined && total_amount < 0) {
      return res.status(400).json({ message: 'Rule 2: Total amount cannot be negative.' });
    }

    await query(
      `UPDATE events
       SET event_name = ?, event_type = ?, event_date = ?, start_time = ?, end_time = ?, location = ?, number_of_days = ?, total_amount = ?, status = ?, notes = ?, package_id = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        event_name,
        event_type,
        event_date,
        start_time || null,
        end_time || null,
        location || null,
        number_of_days || 1,
        total_amount,
        status || 'Confirmed',
        notes || null,
        package_id || null,
        id,
      ]
    );

    const updated = (await query(`SELECT * FROM events WHERE id = ?`, [id]))[0];
    return res.status(200).json({ message: 'Event updated successfully.', event: updated });
  } catch (err: any) {
    console.error('Update event error:', err);
    return res.status(500).json({ message: 'Error updating event.' });
  }
}

export async function deleteEvent(req: AuthenticatedRequest, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: 'Invalid event ID.' });

    // Mark status as Cancelled (Rule 10: Cancelled events excluded from revenue/order stats)
    await query(`UPDATE events SET status = 'Cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [id]);
    return res.status(200).json({ message: 'Event status updated to Cancelled.' });
  } catch (err: any) {
    console.error('Delete event error:', err);
    return res.status(500).json({ message: 'Error cancelling event.' });
  }
}

export async function addPayment(req: AuthenticatedRequest, res: Response) {
  try {
    const eventId = parseInt(req.params.id);
    if (isNaN(eventId)) return res.status(400).json({ message: 'Invalid event ID.' });

    const { amount, payment_date, payment_method, notes } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Rule 3: Payment amount must be greater than zero.' });
    }
    if (!payment_date) {
      return res.status(400).json({ message: 'Payment date is required.' });
    }
    if (!payment_method) {
      return res.status(400).json({ message: 'Payment method is required.' });
    }

    const result = await addPaymentToEvent(eventId, parseFloat(amount), payment_date, payment_method, notes);
    return res.status(201).json({ message: 'Payment recorded successfully.', payment: result });
  } catch (err: any) {
    console.error('Add payment error:', err.message);
    return res.status(400).json({ message: err.message || 'Error recording payment.' });
  }
}

export async function updateDeliveryDate(req: AuthenticatedRequest, res: Response) {
  try {
    const eventId = parseInt(req.params.id);
    if (isNaN(eventId)) return res.status(400).json({ message: 'Invalid event ID.' });

    const { delivery_date, reason } = req.body;
    const result = await updateDeliveryDateWithReason(eventId, delivery_date, reason);

    return res.status(200).json({ message: 'Delivery date updated successfully.', result });
  } catch (err: any) {
    console.error('Update delivery date error:', err.message);
    return res.status(400).json({ message: err.message || 'Error updating delivery date.' });
  }
}

export async function checkConflict(req: AuthenticatedRequest, res: Response) {
  try {
    const { event_date, number_of_days, exclude_id } = req.query;
    if (!event_date) return res.status(400).json({ message: 'event_date parameter is required.' });

    const conflicts = await checkEventConflict(
      String(event_date),
      number_of_days ? parseInt(String(number_of_days)) : 1,
      null,
      null,
      null,
      exclude_id ? parseInt(String(exclude_id)) : undefined
    );

    return res.status(200).json({ hasConflict: conflicts.length > 0, conflicts });
  } catch (err: any) {
    console.error('Check conflict error:', err);
    return res.status(500).json({ message: 'Error checking date conflict.' });
  }
}
