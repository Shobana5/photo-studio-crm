import { Response } from 'express';
import { query } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getDashboardData(req: AuthenticatedRequest, res: Response) {
  try {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    // Current Month Range
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];

    // Next Month Range
    const startOfNextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1).toISOString().split('T')[0];
    const endOfNextMonth = new Date(today.getFullYear(), today.getMonth() + 2, 0).toISOString().split('T')[0];

    // Next 7 Days Range
    const next7DaysDate = new Date(today);
    next7DaysDate.setDate(today.getDate() + 7);
    const next7DaysStr = next7DaysDate.toISOString().split('T')[0];

    // 1. All non-cancelled events
    const allEvents = await query(`
      SELECT e.*, c.name as customer_name, c.phone as customer_phone,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE event_id = e.id) as amount_paid
      FROM events e
      JOIN customers c ON e.customer_id = c.id
      WHERE e.status != 'Cancelled'
      ORDER BY e.event_date ASC
    `);

    let totalEvents = allEvents.length;
    let upcomingEvents = 0;
    let completedEvents = 0;
    let eventsThisMonth = 0;
    let eventsNextMonth = 0;
    let pendingPaymentsCount = 0;
    let totalOutstandingBalance = 0;

    const deliveryAlerts: any[] = [];
    const upcomingNext7Days: any[] = [];

    allEvents.forEach((ev: any) => {
      const total = parseFloat(ev.total_amount || 0);
      const paid = parseFloat(ev.amount_paid || 0);
      const balance = Math.max(0, total - paid);

      // Event Counts
      if (ev.status === 'Delivered' || ev.status === 'Shoot Completed') {
        completedEvents++;
      } else if (ev.status === 'Upcoming' || ev.status === 'Confirmed' || ev.status === 'Inquiry') {
        upcomingEvents++;
      }

      if (ev.event_date >= startOfMonth && ev.event_date <= endOfMonth) {
        eventsThisMonth++;
      }
      if (ev.event_date >= startOfNextMonth && ev.event_date <= endOfNextMonth) {
        eventsNextMonth++;
      }

      // Pending Payments
      if (balance > 0) {
        pendingPaymentsCount++;
        totalOutstandingBalance += balance;
      }

      // Upcoming in next 7 days
      if (ev.event_date >= todayStr && ev.event_date <= next7DaysStr) {
        upcomingNext7Days.push({
          id: ev.id,
          event_name: ev.event_name,
          customer_name: ev.customer_name,
          event_date: ev.event_date,
          status: ev.status,
        });
      }

      // 10-day Delivery Alerts Logic
      if (ev.status !== 'Delivered') {
        const deliveryDateObj = new Date(ev.delivery_date);
        const diffMs = deliveryDateObj.getTime() - today.getTime();
        const diffDays = Math.ceil(diffMs / (1000 * 3600 * 24));

        if (diffDays < 0) {
          deliveryAlerts.push({
            type: 'OVERDUE',
            severity: 'error',
            message: `🔴 Delivery Overdue: "${ev.event_name}" - Customer: ${ev.customer_name}`,
            eventId: ev.id,
            deliveryDate: ev.delivery_date,
            daysOverdue: Math.abs(diffDays),
          });
        } else if (diffDays === 0) {
          deliveryAlerts.push({
            type: 'DUE_TODAY',
            severity: 'warning',
            message: `🔴 Delivery Due Today: "${ev.event_name}" - Customer: ${ev.customer_name}`,
            eventId: ev.id,
            deliveryDate: ev.delivery_date,
            daysRemaining: 0,
          });
        } else if (diffDays <= 10) {
          deliveryAlerts.push({
            type: 'REMINDER_10_DAYS',
            severity: 'info',
            message: `⚠ Delivery Reminder: "${ev.event_name}" - Customer: ${ev.customer_name} (${diffDays} days remaining)`,
            eventId: ev.id,
            deliveryDate: ev.delivery_date,
            daysRemaining: diffDays,
          });
        }
      }
    });

    // 2. Revenue Calculations based on ACTUAL PAYMENTS RECEIVED (Rule 17)
    const allPayments = await query(`
      SELECT p.amount, p.payment_date
      FROM payments p
      JOIN events e ON p.event_id = e.id
      WHERE e.status != 'Cancelled'
    `);

    let totalRevenue = 0;
    let currentMonthRevenue = 0;

    allPayments.forEach((p: any) => {
      const amt = parseFloat(p.amount || 0);
      totalRevenue += amt;

      if (p.payment_date >= startOfMonth && p.payment_date <= endOfMonth) {
        currentMonthRevenue += amt;
      }
    });

    // 3. Current Month Expenses & Net Profit
    const monthExpenses = await query(`
      SELECT amount FROM expenses WHERE expense_date >= ? AND expense_date <= ?
    `, [startOfMonth, endOfMonth]);

    let currentMonthExpenses = 0;
    monthExpenses.forEach((exp: any) => {
      currentMonthExpenses += parseFloat(exp.amount || 0);
    });

    const netMonthlyProfit = currentMonthRevenue - currentMonthExpenses;

    // 4. Monthly Orders & Turnover calculation (universal across MySQL & SQLite)
    const currentYear = today.getFullYear();
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const monthEventsMap = new Array(12).fill(0);
    allEvents.forEach((ev: any) => {
      const d = new Date(ev.event_date);
      if (d.getFullYear() === currentYear) {
        monthEventsMap[d.getMonth()]++;
      }
    });

    const monthTurnoverMap = new Array(12).fill(0);
    allPayments.forEach((p: any) => {
      const d = new Date(p.payment_date);
      if (d.getFullYear() === currentYear) {
        monthTurnoverMap[d.getMonth()] += parseFloat(p.amount || 0);
      }
    });

    const monthlyEventsData = monthNames.map((name, idx) => ({
      month: name,
      events: monthEventsMap[idx],
    }));

    const monthlyTurnoverData = monthNames.map((name, idx) => ({
      month: name,
      revenue: monthTurnoverMap[idx],
    }));

    return res.status(200).json({
      summaryCards: {
        totalEvents,
        upcomingEvents,
        completedEvents,
        pendingPaymentsCount,
        totalRevenue,
        currentMonthRevenue,
        currentMonthExpenses,
        netMonthlyProfit,
        outstandingBalance: totalOutstandingBalance,
        eventsThisMonth,
        eventsNextMonth,
      },
      alerts: {
        deliveryAlerts,
        pendingPaymentsCount,
        totalOutstandingBalance,
        upcomingNext7Days,
      },
      charts: {
        monthlyEvents: monthlyEventsData,
        monthlyTurnover: monthlyTurnoverData,
      },
    });
  } catch (err: any) {
    console.error('Dashboard data error:', err);
    return res.status(500).json({ message: 'Error retrieving dashboard metrics.' });
  }
}
