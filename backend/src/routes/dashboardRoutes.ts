import { Router } from 'express';
import { getDashboardData } from '../controllers/dashboardController';
import { authenticateAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateAdmin);
router.get('/', getDashboardData);

export default router;
