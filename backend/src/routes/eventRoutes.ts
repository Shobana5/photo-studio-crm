import { Router } from 'express';
import {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  addPayment,
  updateDeliveryDate,
  checkConflict,
} from '../controllers/eventController';
import { authenticateAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateAdmin);

router.get('/', getEvents);
router.post('/', createEvent);
router.get('/check-conflict', checkConflict);
router.get('/:id', getEventById);
router.put('/:id', updateEvent);
router.delete('/:id', deleteEvent);

router.post('/:id/payments', addPayment);
router.put('/:id/delivery-date', updateDeliveryDate);

export default router;
