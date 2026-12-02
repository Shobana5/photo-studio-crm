import bcrypt from 'bcryptjs';
import { initDb, query } from './db';

export async function seedDatabase() {
  await initDb();

  console.log('🌱 Checking seed data...');

  // 1. Seed Admin
  const existingAdmins = await query('SELECT * FROM admins WHERE email = ?', ['admin@photostudio.com']);
  if (existingAdmins.length === 0) {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('admin123', salt);
    await query('INSERT INTO admins (email, password_hash) VALUES (?, ?)', [
      'admin@photostudio.com',
      passwordHash,
    ]);
    console.log('✅ Created default admin account: admin@photostudio.com / admin123');
  } else {
    console.log('ℹ️ Admin account already exists.');
  }

  // 2. Seed Default Packages
  const existingPackages = await query('SELECT * FROM packages');
  if (existingPackages.length === 0) {
    const packagesData = [
      {
        name: 'Standard Wedding Package',
        description: 'Comprehensive wedding photography and videography coverage.',
        price: 75000.0,
        duration_hours: 12,
        included_services: JSON.stringify(['Photography', 'Videography', 'Photo editing', 'Album']),
        notes: 'Includes 1 deluxe photo album.',
        is_active: 1,
      },
      {
        name: 'Premium Wedding & Drone Package',
        description: 'Full 2-day wedding coverage with drone shots and pre-wedding shoot.',
        price: 150000.0,
        duration_hours: 24,
        included_services: JSON.stringify(['Photography', 'Videography', 'Drone', 'Pre-wedding shoot', 'Photo editing', 'Video editing', 'Album']),
        notes: '2 Photographers + 2 Videographers + Drone Pilot.',
        is_active: 1,
      },
      {
        name: 'Birthday & Party Special',
        description: '3-hour event coverage with edited digital photos.',
        price: 15000.0,
        duration_hours: 3,
        included_services: JSON.stringify(['Photography', 'Photo editing']),
        notes: 'Delivered via cloud gallery link.',
        is_active: 1,
      },
      {
        name: 'Maternity & Baby Shoot',
        description: 'Studio and outdoor portrait session for maternity and newborn.',
        price: 25000.0,
        duration_hours: 4,
        included_services: JSON.stringify(['Photography', 'Photo editing', 'Album']),
        notes: 'Props included.',
        is_active: 1,
      },
    ];

    for (const pkg of packagesData) {
      await query(
        `INSERT INTO packages (name, description, price, duration_hours, included_services, notes, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [pkg.name, pkg.description, pkg.price, pkg.duration_hours, pkg.included_services, pkg.notes, pkg.is_active]
      );
    }
    console.log('✅ Seeded default photo studio packages.');
  }

  // 3. Seed Sample Customers & Events if empty
  const existingCustomers = await query('SELECT * FROM customers');
  if (existingCustomers.length === 0) {
    const res1: any = await query(
      `INSERT INTO customers (name, phone, email, address, notes) VALUES (?, ?, ?, ?, ?)`,
      ['Priya Sharma', '+91 9876543210', 'priya.sharma@example.com', '123 Garden View, MG Road, City', 'Prefers traditional lighting']
    );
    const customer1Id = res1.insertId || res1[0]?.insertId;

    const res2: any = await query(
      `INSERT INTO customers (name, phone, email, address, notes) VALUES (?, ?, ?, ?, ?)`,
      ['Rajesh Kumar', '+91 9812345678', 'rajesh.k@example.com', '45 Park Avenue, Indiranagar, City', 'Birthday shoot for daughter']
    );
    const customer2Id = res2.insertId || res2[0]?.insertId;

    const packages = await query('SELECT * FROM packages');
    const weddingPkgId = packages[0].id;
    const birthdayPkgId = packages[2].id;

    // Dates relative to current date for immediate alert verification
    const today = new Date();
    
    // Event 1: Wedding event with delivery date in 7 days (Triggers 10-day reminder alert!)
    const event1Date = new Date(today);
    event1Date.setDate(today.getDate() - 5);
    const delivery1Date = new Date(today);
    delivery1Date.setDate(today.getDate() + 7);

    const event1Res: any = await query(
      `INSERT INTO events (customer_id, package_id, event_name, event_type, event_date, start_time, end_time, location, number_of_days, total_amount, delivery_date, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        customer1Id,
        weddingPkgId,
        'Priya & Rahul Wedding',
        'Wedding',
        event1Date.toISOString().split('T')[0],
        '09:00:00',
        '22:00:00',
        'Grand Palace Convention Center',
        1,
        75000.0,
        delivery1Date.toISOString().split('T')[0],
        'Editing',
        'Advance paid. Delivery scheduled soon.'
      ]
    );
    const event1Id = event1Res.insertId || event1Res[0]?.insertId;

    // Payment 1 for Event 1: Advance payment of 30,000 (Balance = 45,000)
    await query(
      `INSERT INTO payments (event_id, amount, payment_date, payment_method, notes) VALUES (?, ?, ?, ?, ?)`,
      [event1Id, 30000.0, event1Date.toISOString().split('T')[0], 'Bank Transfer', 'Advance booking payment']
    );

    // Event 2: Birthday event with overdue delivery (Delivery date 3 days ago, triggers Overdue alert!)
    const event2Date = new Date(today);
    event2Date.setDate(today.getDate() - 15);
    const delivery2Date = new Date(today);
    delivery2Date.setDate(today.getDate() - 3);

    const event2Res: any = await query(
      `INSERT INTO events (customer_id, package_id, event_name, event_type, event_date, start_time, end_time, location, number_of_days, total_amount, delivery_date, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        customer2Id,
        birthdayPkgId,
        'Ananya 5th Birthday Party',
        'Birthday',
        event2Date.toISOString().split('T')[0],
        '16:00:00',
        '20:00:00',
        'Fun zone Hall, Commercial Street',
        1,
        15000.0,
        delivery2Date.toISOString().split('T')[0],
        'Shoot Completed',
        'Awaiting remaining payment'
      ]
    );
    const event2Id = event2Res.insertId || event2Res[0]?.insertId;

    // Payment 1 for Event 2: Advance payment of 5,000
    await query(
      `INSERT INTO payments (event_id, amount, payment_date, payment_method, notes) VALUES (?, ?, ?, ?, ?)`,
      [event2Id, 5000.0, event2Date.toISOString().split('T')[0], 'UPI', 'Initial deposit']
    );

    // Sample Expenses for the current month
    const todayStr = today.toISOString().split('T')[0];
    await query(
      `INSERT INTO expenses (title, amount, expense_date, category, notes) VALUES (?, ?, ?, ?, ?)`,
      ['Second Shooter Assistant Fee', 3500.0, todayStr, 'Salary & Freelance', 'Priya & Rahul Wedding shoot assistance']
    );
    await query(
      `INSERT INTO expenses (title, amount, expense_date, category, notes) VALUES (?, ?, ?, ?, ?)`,
      ['Travel & Fuel Allowance', 1200.0, todayStr, 'Travel', 'Outstation venue visit for site inspection']
    );
    await query(
      `INSERT INTO expenses (title, amount, expense_date, category, notes) VALUES (?, ?, ?, ?, ?)`,
      ['Memory Cards & Hard Drive', 4800.0, todayStr, 'Equipment', 'SanDisk Extreme 128GB SD Cards & 2TB Backup HDD']
    );

    console.log('✅ Seeded sample customers, events, payment history, and expenses.');
  }

  console.log('🎉 Seed completed successfully.');
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
