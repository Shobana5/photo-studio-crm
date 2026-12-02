import { Router } from 'express';
import { authenticateAdmin } from '../middleware/auth';
import { getExpenses, createExpense, deleteExpense } from '../controllers/expenseController';

const router = Router();

router.use(authenticateAdmin);

router.get('/', getExpenses);
router.post('/', createExpense);
router.delete('/:id', deleteExpense);

export default router;
