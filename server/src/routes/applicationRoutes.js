import { Router } from 'express';
import {
  createApplication,
  deleteApplication,
  getApplicationById,
  listApplications,
  updateApplication
} from '../controllers/applicationController.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(listApplications));
router.get('/:id', asyncHandler(getApplicationById));
router.post('/', asyncHandler(createApplication));
router.put('/:id', asyncHandler(updateApplication));
router.delete('/:id', asyncHandler(deleteApplication));

export default router;
