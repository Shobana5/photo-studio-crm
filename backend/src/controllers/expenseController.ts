import { Response } from 'express';
import { query } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getExpenses(req: AuthenticatedRequest, res: Response) {
  try {
    const today = new Date();
    const targetYear = req.query.year ? parseInt(String(req.query.year)) : today.getFullYear();
    const targetMonth = req.query.month ? parseInt(String(req.query.month)) : today.getMonth() + 1; // 1-12

    const monthStr = String(targetMonth).padStart(2, '0');
    const monthPrefix = `${targetYear}-${monthStr}`;

    // Fetch all expenses for the selected month
    const expenses = await query(
      `SELECT * FROM expenses WHERE expense_date LIKE ? ORDER BY expense_date DESC, id DESC`,
      [`${monthPrefix}%`]
    );

    // Calculate total monthly expense
    let totalMonthlyExpense = 0;
    const categoryTotals: { [cat: string]: number } = {};

    expenses.forEach((exp: any) => {
      const amt = parseFloat(exp.amount || 0);
      totalMonthlyExpense += amt;

      const cat = exp.category || 'General';
      categoryTotals[cat] = (categoryTotals[cat] || 0) + amt;
    });

    const categoryBreakdown = Object.keys(categoryTotals).map((cat) => ({
      category: cat,
      total: categoryTotals[cat],
    }));

    return res.status(200).json({
      year: targetYear,
      month: targetMonth,
      totalMonthlyExpense,
      categoryBreakdown,
      expenses,
    });
  } catch (err: any) {
    console.error('Get expenses error:', err);
    return res.status(500).json({ message: 'Error retrieving expenses.' });
  }
}

export async function createExpense(req: AuthenticatedRequest, res: Response) {
  try {
    const { title, amount, expense_date, category, notes } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Expense title is required.' });
    }

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Expense amount must be a number greater than zero.' });
    }

    if (!expense_date) {
      return res.status(400).json({ message: 'Expense date is required.' });
    }

    const expCategory = category && category.trim() ? category.trim() : 'General';

    const result: any = await query(
      `INSERT INTO expenses (title, amount, expense_date, category, notes) VALUES (?, ?, ?, ?, ?)`,
      [title.trim(), numericAmount, expense_date, expCategory, notes ? notes.trim() : null]
    );

    const newExpenseId = result.insertId || result[0]?.insertId;
    const newExpense = (await query(`SELECT * FROM expenses WHERE id = ?`, [newExpenseId]))[0];

    return res.status(201).json({
      message: 'Expense recorded successfully.',
      expense: newExpense,
    });
  } catch (err: any) {
    console.error('Create expense error:', err);
    return res.status(500).json({ message: 'Error recording expense.' });
  }
}

export async function deleteExpense(req: AuthenticatedRequest, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: 'Invalid expense ID.' });

    await query(`DELETE FROM expenses WHERE id = ?`, [id]);

    return res.status(200).json({ message: 'Expense deleted successfully.' });
  } catch (err: any) {
    console.error('Delete expense error:', err);
    return res.status(500).json({ message: 'Error deleting expense.' });
  }
}
