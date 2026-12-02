import request from 'supertest';
import app from '../src/app';
import { seedDatabase } from '../src/config/seed';
import { query } from '../src/config/db';

describe('Photo Studio CRM - Business Logic & REST API Integration Tests', () => {
  let adminToken: string;
  let createdCustomerId: number;
  let createdPackageId: number;
  let createdEventId: number;

  beforeAll(async () => {
    // Clean tables for clean test state
    await seedDatabase();
    await query(`DELETE FROM delivery_date_history`);
    await query(`DELETE FROM payments`);
    await query(`DELETE FROM events`);
    await query(`DELETE FROM customers`);
    await query(`DELETE FROM packages`);
    // Re-seed default data
    await seedDatabase();
  });

  // 1. Authentication Tests
  describe('Authentication Module', () => {
    it('should reject login with invalid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@photostudio.com', password: 'wrongpassword' });
      expect(res.status).toBe(401);
      expect(res.body.message).toContain('Invalid credentials');
    });

    it('should successfully log in admin and return JWT token', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@photostudio.com', password: 'admin123' });
      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      adminToken = res.body.token;
    });

    it('should reject unauthenticated access to protected routes', async () => {
      const res = await request(app).get('/api/dashboard');
      expect(res.status).toBe(401);
    });
  });

  // 2. Customer Management Tests
  describe('Customer Management Module', () => {
    it('should create a new customer', async () => {
      const res = await request(app)
        .post('/api/customers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Anand Kumar',
          phone: '+91 9988776655',
          email: 'anand.k@example.com',
          address: '77 Residency Road',
          notes: 'Test client',
        });
      expect(res.status).toBe(201);
      expect(res.body.customer.id).toBeDefined();
      createdCustomerId = res.body.customer.id;
    });

    it('should search and retrieve customers list', async () => {
      const res = await request(app)
        .get('/api/customers?q=Anand')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.customers.length).toBeGreaterThan(0);
    });
  });

  // 3. Package Management Tests
  describe('Package Management Module', () => {
    it('should create a new photography package', async () => {
      const res = await request(app)
        .post('/api/packages')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Custom Portrait Suite',
          description: 'Special studio portrait package',
          price: 20000.0,
          duration_hours: 3,
          included_services: ['Photography', 'Photo editing'],
          is_active: true,
        });
      expect(res.status).toBe(201);
      expect(res.body.package.id).toBeDefined();
      createdPackageId = res.body.package.id;
    });
  });

  // 4. Event Booking & Business Rules Tests
  describe('Event Booking & Business Rules', () => {
    it('should reject event creation if delivery date is before event date (Rule 1)', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customer_id: createdCustomerId,
          package_id: createdPackageId,
          event_name: 'Invalid Date Booking',
          event_type: 'Outdoor Shoot',
          event_date: '2026-10-15',
          delivery_date: '2026-10-10', // Invalid! Before event date
          total_amount: 20000.0,
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Rule 1');
    });

    it('should create event and record advance payment', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customer_id: createdCustomerId,
          package_id: createdPackageId,
          event_name: 'Anand & Sunita Engagement',
          event_type: 'Engagement',
          event_date: '2026-11-20',
          delivery_date: '2026-12-05',
          total_amount: 20000.0,
          advance_payment: 5000.0,
          payment_method: 'UPI',
        });
      expect(res.status).toBe(201);
      expect(res.body.eventId).toBeDefined();
      createdEventId = res.body.eventId;
    });

    it('should detect and prevent double booking conflicts (Rule 6)', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customer_id: createdCustomerId,
          package_id: createdPackageId,
          event_name: 'Conflicting Booking Attempt',
          event_type: 'Engagement',
          event_date: '2026-11-20', // Same date!
          delivery_date: '2026-12-05',
          total_amount: 20000.0,
        });
      expect(res.status).toBe(409);
      expect(res.body.hasConflict).toBe(true);
    });
  });

  // 5. Payment Ledger & Balance Tests
  describe('Payment Ledger & Balance Rules', () => {
    it('should compute remaining balance correctly', async () => {
      const res = await request(app)
        .get(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.event.total_amount).toBe(20000);
      expect(res.body.event.amount_paid).toBe(5000);
      expect(res.body.event.balance).toBe(15000);
      expect(res.body.event.payment_status).toBe('Partially Paid');
    });

    it('should reject payment exceeding remaining balance (Rule 4)', async () => {
      const res = await request(app)
        .post(`/api/events/${createdEventId}/payments`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          amount: 25000.0, // Exceeds balance of 15000!
          payment_date: '2026-11-21',
          payment_method: 'Cash',
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Rule 4');
    });

    it('should accept valid payment and update balance to 0', async () => {
      const res = await request(app)
        .post(`/api/events/${createdEventId}/payments`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          amount: 15000.0,
          payment_date: '2026-11-21',
          payment_method: 'Bank Transfer',
          notes: 'Final settlement',
        });
      expect(res.status).toBe(201);
      expect(res.body.payment.balance).toBe(0);

      // Verify status becomes Fully Paid
      const detailRes = await request(app)
        .get(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(detailRes.body.event.payment_status).toBe('Fully Paid');
    });
  });

  // 6. Delivery Date Rescheduling & Audit Log
  describe('Delivery Date Rescheduling & Audit Log', () => {
    it('should require a reason string to update delivery date (Rule 8)', async () => {
      const res = await request(app)
        .put(`/api/events/${createdEventId}/delivery-date`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          delivery_date: '2026-12-15',
          reason: '', // Empty reason!
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Rule 8');
    });

    it('should update delivery date and log history record when reason is supplied', async () => {
      const res = await request(app)
        .put(`/api/events/${createdEventId}/delivery-date`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          delivery_date: '2026-12-15',
          reason: 'Client requested extra video edits',
        });
      expect(res.status).toBe(200);

      const detailRes = await request(app)
        .get(`/api/events/${createdEventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(detailRes.body.event.delivery_date).toBe('2026-12-15');
      expect(detailRes.body.deliveryHistory.length).toBeGreaterThan(0);
      expect(detailRes.body.deliveryHistory[0].reason).toContain('extra video edits');
    });
  });

  // 7. Dashboard Metrics & Financial Turnover Tests
  describe('Dashboard Metrics & Financial Turnover', () => {
    it('should return aggregate dashboard metrics and 10-day reminders', async () => {
      const res = await request(app)
        .get('/api/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.summaryCards).toBeDefined();
      expect(res.body.alerts.deliveryAlerts).toBeDefined();
      expect(res.body.charts.monthlyTurnover).toBeDefined();
    });
  });
});
