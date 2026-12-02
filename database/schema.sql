-- Photo Studio CRM - MySQL Database Schema
-- Run this DDL script against your target database (e.g. photo_studio_crm or cloud defaultdb).

-- 1. Admin Table (Single Owner / Admin)
CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Customers Table
CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  email VARCHAR(255) DEFAULT NULL,
  address TEXT DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_customer_name (name),
  INDEX idx_customer_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Packages Table
CREATE TABLE IF NOT EXISTS packages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT DEFAULT NULL,
  price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  duration_hours INT DEFAULT 0,
  included_services JSON NOT NULL,
  notes TEXT DEFAULT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_package_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Events / Bookings Table
CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_ref VARCHAR(50) DEFAULT NULL,
  customer_id INT NOT NULL,
  package_id INT DEFAULT NULL,
  event_name VARCHAR(255) NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  event_date DATE NOT NULL,
  start_time TIME DEFAULT NULL,
  end_time TIME DEFAULT NULL,
  time_slot VARCHAR(50) DEFAULT 'Custom',
  location VARCHAR(255) DEFAULT NULL,
  number_of_days INT DEFAULT 1,
  total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  amount_due_date DATE DEFAULT NULL,
  delivery_date DATE NOT NULL,
  status ENUM('Inquiry', 'Confirmed', 'Upcoming', 'Shoot Completed', 'Editing', 'Ready for Delivery', 'Delivered', 'Cancelled') DEFAULT 'Confirmed',
  notes TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_events_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_events_package FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_event_date (event_date),
  INDEX idx_delivery_date (delivery_date),
  INDEX idx_event_status (status),
  INDEX idx_event_type (event_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Payments Table (Transaction History)
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  payment_date DATE NOT NULL,
  payment_method ENUM('Cash', 'Bank Transfer', 'UPI', 'Credit Card', 'Cheque', 'Other') NOT NULL,
  notes TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_payment_event (event_id),
  INDEX idx_payment_date (payment_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Delivery Date History Table
CREATE TABLE IF NOT EXISTS delivery_date_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  old_delivery_date DATE NOT NULL,
  new_delivery_date DATE NOT NULL,
  reason TEXT NOT NULL,
  changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_delivery_history_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_delivery_history_event (event_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Expenses Table (Daily Business Expenses)
CREATE TABLE IF NOT EXISTS expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  expense_date DATE NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'General',
  notes TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_expense_date (expense_date),
  INDEX idx_expense_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. Enquiries Table (Leads before converting to Customers)
CREATE TABLE IF NOT EXISTS enquiries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  email VARCHAR(255) DEFAULT NULL,
  event_type VARCHAR(100) DEFAULT NULL,
  enquiry_date DATE NOT NULL,
  expected_event_date DATE DEFAULT NULL,
  budget DECIMAL(12, 2) DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  status ENUM('New', 'Follow Up', 'Converted', 'Lost') DEFAULT 'New',
  converted_customer_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_enquiries_customer FOREIGN KEY (converted_customer_id) REFERENCES customers(id) ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_enquiry_status (status),
  INDEX idx_enquiry_date (enquiry_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
