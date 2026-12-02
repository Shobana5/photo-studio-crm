import { Response } from 'express';
import { query } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getCalendarEvents(req: AuthenticatedRequest, res: Response) {
  try {
    const { year, month } = req.query;

    let sql = `
      SELECT e.id, e.event_name, e.event_type, e.event_date, e.start_time, e.end_time, e.status, e.delivery_date, e.total_amount,
             c.name as customer_name, c.phone as customer_phone,
             (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE event_id = e.id) as amount_paid
      FROM events e
      JOIN customers c ON e.customer_id = c.id
      WHERE e.status != 'Cancelled'
    `;
    const params: any[] = [];

    if (year && month) {
      const yearNum = parseInt(String(year));
      const monthNum = parseInt(String(month));
      const startDate = `${yearNum}-${String(monthNum).padStart(2, '0')}-01`;
      const lastDay = new Date(yearNum, monthNum, 0).getDate();
      const endDate = `${yearNum}-${String(monthNum).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

      sql += ` AND e.event_date >= ? AND e.event_date <= ?`;
      params.push(startDate, endDate);
    }

    sql += ` ORDER BY e.event_date ASC`;

    const events = await query(sql, params);

    const formattedEvents = events.map((ev) => {
      const total = parseFloat(ev.total_amount || 0);
      const paid = parseFloat(ev.amount_paid || 0);
      const balance = Math.max(0, total - paid);

      return {
        ...ev,
        total_amount: total,
        amount_paid: paid,
        balance,
        isFullyPaid: balance === 0,
      };
    });

    return res.status(200).json({ events: formattedEvents });
  } catch (err: any) {
    console.error('Calendar events error:', err);
    return res.status(500).json({ message: 'Error retrieving calendar events.' });
  }
}
