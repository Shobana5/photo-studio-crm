import { Router } from 'express';
import { getPackages, createPackage, updatePackage, deletePackage } from '../controllers/packageController';
import { authenticateAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateAdmin);

router.get('/', getPackages);
router.post('/', createPackage);
router.put('/:id', updatePackage);
router.delete('/:id', deletePackage);

export default router;
