import { query, withTransaction } from '../config/db';

export interface EventInput {
  customer_id: number;
  package_id?: number | null;
  event_name: string;
  event_type: string;
  event_date: string; // YYYY-MM-DD
  start_time?: string | null;
  end_time?: string | null;
  time_slot?: string | null; // 'Morning' | 'Afternoon' | 'Evening' | 'Custom'
  location?: string | null;
  number_of_days?: number;
  total_amount: number;
  amount_due_date?: string | null; // YYYY-MM-DD
  delivery_date: string; // YYYY-MM-DD
  status?: string;
  notes?: string | null;
  advance_payment?: number;
  payment_method?: string;
  override_conflict?: boolean;
}

// Time slot ranges for overlap detection
const SLOT_TIMES: Record<string, { start: string; end: string }> = {
  Morning:   { start: '06:00', end: '12:00' },
  Afternoon: { start: '12:00', end: '17:00' },
  Evening:   { start: '17:00', end: '22:00' },
};

function timesToOverlap(
  aSlot: string | null, aStart: string | null, aEnd: string | null,
  bSlot: string | null, bStart: string | null, bEnd: string | null
): boolean {
  // Resolve actual time ranges
  const aRange = aSlot && SLOT_TIMES[aSlot]
    ? SLOT_TIMES[aSlot]
    : { start: aStart || '00:00', end: aEnd || '23:59' };
  const bRange = bSlot && SLOT_TIMES[bSlot]
    ? SLOT_TIMES[bSlot]
    : { start: bStart || '00:00', end: bEnd || '23:59' };

  // Two intervals overlap if start1 < end2 AND start2 < end1
  return aRange.start < bRange.end && bRange.start < aRange.end;
}

export async function checkEventConflict(
  eventDate: string,
  numberOfDays: number = 1,
  timeSlot?: string | null,
  startTime?: string | null,
  endTime?: string | null,
  excludeEventId?: number
) {
  const startDate = new Date(eventDate);
  const endDate = new Date(startDate);
  endDate.setDate(startDate.getDate() + (numberOfDays - 1));

  const startDateStr = startDate.toISOString().split('T')[0];
  const endDateStr = endDate.toISOString().split('T')[0];

  let sql = `SELECT e.*, c.name as customer_name FROM events e JOIN customers c ON e.customer_id = c.id WHERE e.status != 'Cancelled'`;
  const params: any[] = [];

  if (excludeEventId) {
    sql += ` AND e.id != ?`;
    params.push(excludeEventId);
  }

  const existingEvents = await query(sql, params);

  const conflicts = existingEvents.filter((ev) => {
    const evStart = new Date(ev.event_date);
    const evEnd = new Date(evStart);
    evEnd.setDate(evStart.getDate() + ((ev.number_of_days || 1) - 1));

    const evStartStr = evStart.toISOString().split('T')[0];
    const evEndStr = evEnd.toISOString().split('T')[0];

    // Check date range overlap first
    const dateOverlaps = startDateStr <= evEndStr && endDateStr >= evStartStr;
    if (!dateOverlaps) return false;

    // If dates overlap, check time slot overlap
    const timeConflicts = timesToOverlap(
      timeSlot || null, startTime || null, endTime || null,
      ev.time_slot || null, ev.start_time || null, ev.end_time || null
    );

    return timeConflicts;
  });

  return conflicts;
}

export function generateBookingRef(id: number): string {
  return `TCS${10400 + id}`;
}

export async function createEventWithValidation(input: EventInput) {
  // 1. Mandatory Delivery Date Check
  if (!input.delivery_date) {
    throw new Error('Rule 7: Delivery date is mandatory.');
  }

  // 2. Delivery date cannot be before event date (Rule 1)
  if (input.delivery_date < input.event_date) {
    throw new Error('Rule 1: Delivery date cannot be before the event date.');
  }

  // 3. Total amount cannot be negative (Rule 2)
  if (input.total_amount < 0) {
    throw new Error('Rule 2: Total amount cannot be negative.');
  }

  // 4. Time-slot aware double booking prevention (Rule 6)
  const conflicts = await checkEventConflict(
    input.event_date,
    input.number_of_days || 1,
    input.time_slot || null,
    input.start_time || null,
    input.end_time || null
  );

  if (conflicts.length > 0 && !input.override_conflict) {
    const conflictNames = conflicts.map((c) => `"${c.event_name}" (${c.customer_name}) on ${c.event_date} [${c.time_slot || 'Custom'}]`).join(', ');
    const err: any = new Error(`Rule 6: Double Booking Conflict detected with existing booking(s): ${conflictNames}. Confirm to resolve conflict.`);
    err.hasConflict = true;
    err.conflicts = conflicts;
    throw err;
  }

  // Execute in transaction
  return await withTransaction(async (txQuery) => {
    const status = input.status || 'Confirmed';
    const numDays = input.number_of_days || 1;
    const timeSlot = input.time_slot || 'Custom';

    // Derive start/end times from slot if Custom times not provided
    let startTime = input.start_time || null;
    let endTime = input.end_time || null;
    if (SLOT_TIMES[timeSlot]) {
      startTime = startTime || SLOT_TIMES[timeSlot].start;
      endTime = endTime || SLOT_TIMES[timeSlot].end;
    }

    const res = await txQuery(
      `INSERT INTO events (customer_id, package_id, event_name, event_type, event_date, start_time, end_time, time_slot, location, number_of_days, total_amount, amount_due_date, delivery_date, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.customer_id,
        input.package_id || null,
        input.event_name.trim(),
        input.event_type.trim(),
        input.event_date,
        startTime,
        endTime,
        timeSlot,
        input.location ? input.location.trim() : null,
        numDays,
        input.total_amount,
        input.amount_due_date || null,
        input.delivery_date,
        status,
        input.notes ? input.notes.trim() : null,
      ]
    );

    const eventId = (res as any).insertId || (res as any)[0]?.insertId;

    // Generate and store booking_ref
    const bookingRef = generateBookingRef(eventId);
    await txQuery(`UPDATE events SET booking_ref = ? WHERE id = ?`, [bookingRef, eventId]);

    // Record advance payment if provided (Rule 9)
    if (input.advance_payment && input.advance_payment > 0) {
      if (input.advance_payment > input.total_amount) {
        throw new Error('Rule 4: Advance payment cannot exceed the total event amount.');
      }
      await txQuery(
        `INSERT INTO payments (event_id, amount, payment_date, payment_method, notes) VALUES (?, ?, ?, ?, ?)`,
        [eventId, input.advance_payment, input.event_date, input.payment_method || 'Cash', 'Advance booking deposit']
      );
    }

    return eventId;
  });
}

export async function addPaymentToEvent(eventId: number, amount: number, paymentDate: string, paymentMethod: string, notes?: string) {
  if (amount <= 0) {
    throw new Error('Rule 3: Payment amount must be greater than zero.');
  }

  return await withTransaction(async (txQuery) => {
    const events = await txQuery(`SELECT * FROM events WHERE id = ?`, [eventId]);
    if (events.length === 0) {
      throw new Error('Event not found.');
    }
    const event = events[0];

    const payments = await txQuery(`SELECT COALESCE(SUM(amount), 0) as total_paid FROM payments WHERE event_id = ?`, [eventId]);
    const currentPaid = parseFloat(payments[0].total_paid || 0);
    const totalAmount = parseFloat(event.total_amount);
    const balance = totalAmount - currentPaid;

    if (amount > balance) {
      throw new Error(`Rule 4: Payment amount (₹${amount}) exceeds remaining balance (₹${balance.toFixed(2)}).`);
    }

    const res = await txQuery(
      `INSERT INTO payments (event_id, amount, payment_date, payment_method, notes) VALUES (?, ?, ?, ?, ?)`,
      [eventId, amount, paymentDate, paymentMethod, notes || null]
    );

    const newTotalPaid = currentPaid + amount;
    const newBalance = totalAmount - newTotalPaid;

    return {
      paymentId: (res as any).insertId || (res as any)[0]?.insertId,
      amount,
      totalAmount,
      totalPaid: newTotalPaid,
      balance: newBalance,
    };
  });
}

export async function updateDeliveryDateWithReason(eventId: number, newDeliveryDate: string, reason: string) {
  if (!newDeliveryDate) {
    throw new Error('Rule 7: Delivery date is mandatory.');
  }
  if (!reason || !reason.trim()) {
    throw new Error('Rule 8: Reason for changing delivery date is required.');
  }

  const events = await query(`SELECT * FROM events WHERE id = ?`, [eventId]);
  if (events.length === 0) {
    throw new Error('Event not found.');
  }
  const event = events[0];

  if (newDeliveryDate < event.event_date) {
    throw new Error('Rule 1: Delivery date cannot be before the event date.');
  }

  const oldDeliveryDate = event.delivery_date;

  return await withTransaction(async (txQuery) => {
    await txQuery(
      `INSERT INTO delivery_date_history (event_id, old_delivery_date, new_delivery_date, reason) VALUES (?, ?, ?, ?)`,
      [eventId, oldDeliveryDate, newDeliveryDate, reason.trim()]
    );

    await txQuery(
      `UPDATE events SET delivery_date = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [newDeliveryDate, eventId]
    );

    return { oldDeliveryDate, newDeliveryDate, reason };
  });
}
