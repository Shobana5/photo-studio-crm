import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../config/db';
import { generateToken } from '../utils/jwt';
import { AuthenticatedRequest } from '../middleware/auth';

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email/Username and password are required.' });
    }

    const admins = await query('SELECT * FROM admins WHERE email = ?', [email.trim().toLowerCase()]);
    if (admins.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials. Only Admin login is authorized.' });
    }

    const admin = admins[0];
    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials. Incorrect password.' });
    }

    const token = generateToken({ adminId: admin.id, email: admin.email });

    return res.status(200).json({
      message: 'Login successful',
      token,
      admin: {
        id: admin.id,
        email: admin.email,
      },
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Server error during authentication.' });
  }
}

export async function getMe(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.admin) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    const admins = await query('SELECT id, email, created_at FROM admins WHERE id = ?', [req.admin.adminId]);
    if (admins.length === 0) {
      return res.status(404).json({ message: 'Admin account not found.' });
    }

    return res.status(200).json({ admin: admins[0] });
  } catch (err: any) {
    console.error('Get me error:', err);
    return res.status(500).json({ message: 'Server error fetching user profile.' });
  }
}
