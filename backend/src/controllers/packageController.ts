import { Response } from 'express';
import { query } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getPackages(req: AuthenticatedRequest, res: Response) {
  try {
    const activeOnly = req.query.activeOnly === 'true';

    let sql = `SELECT * FROM packages`;
    if (activeOnly) {
      sql += ` WHERE is_active = 1`;
    }
    sql += ` ORDER BY name ASC`;

    const packages = await query(sql);

    // Format included_services as array if string
    const formatted = packages.map((pkg) => ({
      ...pkg,
      included_services: typeof pkg.included_services === 'string'
        ? JSON.parse(pkg.included_services)
        : pkg.included_services || [],
    }));

    return res.status(200).json({ packages: formatted });
  } catch (err: any) {
    console.error('Get packages error:', err);
    return res.status(500).json({ message: 'Error fetching packages.' });
  }
}

export async function createPackage(req: AuthenticatedRequest, res: Response) {
  try {
    const { name, description, price, duration_hours, included_services, notes, is_active } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Package name is required.' });
    }
    if (price === undefined || price < 0) {
      return res.status(400).json({ message: 'Package price must be a non-negative number.' });
    }

    const servicesJson = JSON.stringify(Array.isArray(included_services) ? included_services : []);
    const activeFlag = is_active !== undefined ? (is_active ? 1 : 0) : 1;

    const result = await query(
      `INSERT INTO packages (name, description, price, duration_hours, included_services, notes, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name.trim(), description || null, price, duration_hours || 0, servicesJson, notes || null, activeFlag]
    );

    const newPkgId = result[0].insertId;
    const newPkg = (await query(`SELECT * FROM packages WHERE id = ?`, [newPkgId]))[0];
    newPkg.included_services = Array.isArray(included_services) ? included_services : [];

    return res.status(201).json({
      message: 'Package created successfully.',
      package: newPkg,
    });
  } catch (err: any) {
    console.error('Create package error:', err);
    return res.status(500).json({ message: 'Error creating package.' });
  }
}

export async function updatePackage(req: AuthenticatedRequest, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: 'Invalid package ID.' });

    const { name, description, price, duration_hours, included_services, notes, is_active } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Package name is required.' });
    }
    if (price === undefined || price < 0) {
      return res.status(400).json({ message: 'Package price must be a non-negative number.' });
    }

    const servicesJson = JSON.stringify(Array.isArray(included_services) ? included_services : []);
    const activeFlag = is_active !== undefined ? (is_active ? 1 : 0) : 1;

    await query(
      `UPDATE packages SET name = ?, description = ?, price = ?, duration_hours = ?, included_services = ?, notes = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [name.trim(), description || null, price, duration_hours || 0, servicesJson, notes || null, activeFlag, id]
    );

    const updatedPkg = (await query(`SELECT * FROM packages WHERE id = ?`, [id]))[0];
    updatedPkg.included_services = Array.isArray(included_services) ? included_services : [];

    return res.status(200).json({
      message: 'Package updated successfully.',
      package: updatedPkg,
    });
  } catch (err: any) {
    console.error('Update package error:', err);
    return res.status(500).json({ message: 'Error updating package.' });
  }
}

export async function deletePackage(req: AuthenticatedRequest, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: 'Invalid package ID.' });

    // Soft delete / deactivate package
    await query(`UPDATE packages SET is_active = 0 WHERE id = ?`, [id]);

    return res.status(200).json({ message: 'Package deactivated successfully.' });
  } catch (err: any) {
    console.error('Delete package error:', err);
    return res.status(500).json({ message: 'Error deactivating package.' });
  }
}
