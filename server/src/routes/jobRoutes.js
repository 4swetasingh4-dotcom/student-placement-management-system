import { Router } from 'express';
import {
  createJob,
  deleteJob,
  getJobById,
  listJobs,
  updateJob
} from '../controllers/jobController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(listJobs));
router.get('/:id', asyncHandler(getJobById));
router.post('/', authorize('admin'), asyncHandler(createJob));
router.put('/:id', authorize('admin'), asyncHandler(updateJob));
router.delete('/:id', authorize('admin'), asyncHandler(deleteJob));

export default router;
