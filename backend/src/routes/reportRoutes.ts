import { Router } from 'express';
import { getReportsData } from '../controllers/reportController';
import { authenticateAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateAdmin);
router.get('/', getReportsData);

export default router;
