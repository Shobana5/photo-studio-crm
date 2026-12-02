import { Router } from 'express';
import { getCalendarEvents } from '../controllers/calendarController';
import { authenticateAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateAdmin);
router.get('/', getCalendarEvents);

export default router;
