import { Router } from 'express';
import { authenticateAdmin } from '../middleware/auth';
import {
  getEnquiries,
  createEnquiry,
  updateEnquiry,
  deleteEnquiry,
  convertEnquiryToCustomer,
} from '../controllers/enquiryController';

const router = Router();

router.use(authenticateAdmin);

router.get('/', getEnquiries);
router.post('/', createEnquiry);
router.put('/:id', updateEnquiry);
router.delete('/:id', deleteEnquiry);
router.post('/:id/convert', convertEnquiryToCustomer);

export default router;
