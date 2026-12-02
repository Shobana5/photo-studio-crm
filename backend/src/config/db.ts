import mysql from 'mysql2/promise';
import Database from 'better-sqlite3';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

dotenv.config();

let mysqlPool: mysql.Pool | null = null;
let sqliteDb: Database.Database | null = null;
let isSqlite = false;

export async function initDb() {
  const driver = process.env.DB_DRIVER || 'auto';

  if (driver !== 'sqlite') {
    try {
      const pool = mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '3306'),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'photo_studio_crm',
        dateStrings: true,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        ...(process.env.DB_SSL === 'true' ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: false } } : {}),
      });

      // Test connection
      await pool.query('SELECT 1');
      mysqlPool = pool;
      isSqlite = false;
      console.log('✅ Connected to MySQL Database successfully');
      return;
    } catch (err: any) {
      if (driver === 'mysql') {
        console.error('❌ Failed to connect to MySQL database:', err.message);
        throw err;
      }
      console.warn('⚠️ MySQL connection unavailable, falling back to embedded SQLite database for local execution.');
    }
  }

  // Fallback to SQLite
  const dbDir = path.join(__dirname, '../../data');
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  const dbPath = path.join(dbDir, 'photo_studio_crm.sqlite');
  sqliteDb = new Database(dbPath);
  sqliteDb.pragma('foreign_keys = ON');
  isSqlite = true;
  console.log(`✅ Initialized SQLite Database at ${dbPath}`);
  
  // Ensure tables exist in SQLite if using SQLite driver
  setupSqliteTables();
}

function setupSqliteTables() {
  if (!sqliteDb) return;

  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT NULL,
      address TEXT DEFAULT NULL,
      notes TEXT DEFAULT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS packages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT DEFAULT NULL,
      price REAL NOT NULL DEFAULT 0.00,
      duration_hours INTEGER DEFAULT 0,
      included_services TEXT NOT NULL,
      notes TEXT DEFAULT NULL,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      package_id INTEGER DEFAULT NULL,
      event_name TEXT NOT NULL,
      event_type TEXT NOT NULL,
      event_date TEXT NOT NULL,
      start_time TEXT DEFAULT NULL,
      end_time TEXT DEFAULT NULL,
      location TEXT DEFAULT NULL,
      number_of_days INTEGER DEFAULT 1,
      total_amount REAL NOT NULL DEFAULT 0.00,
      delivery_date TEXT NOT NULL,
      status TEXT DEFAULT 'Confirmed',
      notes TEXT DEFAULT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
      FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      payment_date TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      notes TEXT DEFAULT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS delivery_date_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL,
      old_delivery_date TEXT NOT NULL,
      new_delivery_date TEXT NOT NULL,
      reason TEXT NOT NULL,
      changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      expense_date TEXT NOT NULL,
      category TEXT DEFAULT 'General',
      notes TEXT DEFAULT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

/**
 * Universal Database Query Interface supporting both MySQL and SQLite parameter replacements.
 */
export async function query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  if (mysqlPool) {
    const [rows]: any = await mysqlPool.execute(sql, params);
    if (Array.isArray(rows)) {
      return rows as T[];
    }
    // For ResultSetHeader (INSERT/UPDATE/DELETE), wrap in array and attach properties
    const resArr: any = [rows];
    resArr.insertId = rows.insertId;
    resArr.affectedRows = rows.affectedRows;
    return resArr;
  } else if (sqliteDb) {
    // Convert MYSQL '?' query to SQLite format if needed
    // Normalize JSON params or arrays for SQLite
    const normalizedParams = params.map(p => {
      if (p === undefined) return null;
      if (typeof p === 'boolean') return p ? 1 : 0;
      if (typeof p === 'object' && p !== null && !(p instanceof Date)) return JSON.stringify(p);
      return p;
    });

    const isSelect = /^\s*(SELECT|PRAGMA|SHOW|EXPLAIN)/i.test(sql);
    if (isSelect) {
      const stmt = sqliteDb.prepare(sql);
      const rows = stmt.all(...normalizedParams) as any[];
      return rows.map(parseSqliteRow) as T[];
    } else {
      const stmt = sqliteDb.prepare(sql);
      const result = stmt.run(...normalizedParams);
      // For INSERT queries expecting insertId
      if (sql.trim().toUpperCase().startsWith('INSERT')) {
        return [{ insertId: result.lastInsertRowid, affectedRows: result.changes }] as any;
      }
      return [{ affectedRows: result.changes }] as any;
    }
  } else {
    throw new Error('Database connection not initialized');
  }
}

function parseSqliteRow(row: any): any {
  if (!row) return row;
  const parsed = { ...row };
  // If field is included_services and string, parse JSON
  if (typeof parsed.included_services === 'string') {
    try {
      parsed.included_services = JSON.parse(parsed.included_services);
    } catch (e) {
      // keep raw if not json
    }
  }
  // Convert 1/0 for boolean flags
  if (parsed.is_active !== undefined) {
    parsed.is_active = Boolean(parsed.is_active);
  }
  return parsed;
}

/**
 * Execute callback within a DB transaction.
 */
export async function withTransaction<T>(callback: (connectionQuery: typeof query) => Promise<T>): Promise<T> {
  if (mysqlPool) {
    const conn = await mysqlPool.getConnection();
    await conn.beginTransaction();
    try {
      const txQuery = async (sql: string, params: any[] = []) => {
        const [rows]: any = await conn.execute(sql, params);
        if (Array.isArray(rows)) {
          return rows as any;
        }
        const resArr: any = [rows];
        resArr.insertId = rows.insertId;
        resArr.affectedRows = rows.affectedRows;
        return resArr;
      };
      const result = await callback(txQuery);
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } else if (sqliteDb) {
    sqliteDb.exec('BEGIN TRANSACTION');
    try {
      const result = await callback(query);
      sqliteDb.exec('COMMIT');
      return result;
    } catch (err) {
      sqliteDb.exec('ROLLBACK');
      throw err;
    }
  } else {
    throw new Error('Database connection not initialized');
  }
}
