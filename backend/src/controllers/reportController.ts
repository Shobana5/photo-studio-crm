import { Response } from 'express';
import { query } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getReportsData(req: AuthenticatedRequest, res: Response) {
  try {
    const yearParam = req.query.year ? parseInt(String(req.query.year)) : new Date().getFullYear();

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    // Fetch all non-cancelled events for year
    const allEvents = await query(`
      SELECT e.*, 
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE event_id = e.id) as amount_paid
      FROM events e
      WHERE e.status != 'Cancelled'
    `);

    // Fetch all payments for non-cancelled events
    const allPayments = await query(`
      SELECT p.*
      FROM payments p
      JOIN events e ON p.event_id = e.id
      WHERE e.status != 'Cancelled'
    `);

    const monthOrdersMap = new Array(12).fill(0);
    const monthRevenueMap = new Array(12).fill(0);
    const typeCountMap: { [key: string]: number } = {};

    let totalOrders = 0;
    let completedEvents = 0;
    let upcomingEvents = 0;
    let outstandingBalance = 0;

    allEvents.forEach((ev: any) => {
      const d = new Date(ev.event_date);
      const total = parseFloat(ev.total_amount || 0);
      const paid = parseFloat(ev.amount_paid || 0);

      if (d.getFullYear() === yearParam) {
        totalOrders++;
        monthOrdersMap[d.getMonth()]++;

        // Event type stats
        const type = ev.event_type || 'Other';
        typeCountMap[type] = (typeCountMap[type] || 0) + 1;

        if (ev.status === 'Delivered' || ev.status === 'Shoot Completed') {
          completedEvents++;
        } else if (ev.status === 'Upcoming' || ev.status === 'Confirmed' || ev.status === 'Inquiry') {
          upcomingEvents++;
        }

        if (total > paid) {
          outstandingBalance += (total - paid);
        }
      }
    });

    let totalRevenueReceived = 0;
    allPayments.forEach((p: any) => {
      const d = new Date(p.payment_date);
      const amt = parseFloat(p.amount || 0);
      if (d.getFullYear() === yearParam) {
        totalRevenueReceived += amt;
        monthRevenueMap[d.getMonth()] += amt;
      }
    });

    const monthlyOrders = monthNames.map((name, idx) => ({
      month: name,
      events: monthOrdersMap[idx],
    }));

    const monthlyRevenue = monthNames.map((name, idx) => ({
      month: name,
      revenue: monthRevenueMap[idx],
    }));

    const eventTypeDistribution = Object.keys(typeCountMap).map((type) => ({
      type,
      count: typeCountMap[type],
    }));

    return res.status(200).json({
      selectedYear: yearParam,
      summary: {
        totalOrders,
        completedEvents,
        upcomingEvents,
        totalRevenueReceived,
        outstandingBalance,
      },
      charts: {
        monthlyOrders,
        monthlyRevenue,
        eventTypeDistribution,
      },
    });
  } catch (err: any) {
    console.error('Reports data error:', err);
    return res.status(500).json({ message: 'Error generating statistics report.' });
  }
}
