import { Router } from 'express';
import {
  createCompany,
  deleteCompany,
  getCompanyById,
  listCompanies,
  updateCompany
} from '../controllers/companyController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(listCompanies));
router.get('/:id', asyncHandler(getCompanyById));
router.post('/', authorize('admin'), asyncHandler(createCompany));
router.put('/:id', authorize('admin'), asyncHandler(updateCompany));
router.delete('/:id', authorize('admin'), asyncHandler(deleteCompany));

export default router;
