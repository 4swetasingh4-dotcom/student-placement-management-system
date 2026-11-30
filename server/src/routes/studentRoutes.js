import { Router } from 'express';
import {
  createStudent,
  deleteStudent,
  getStudentById,
  listStudents,
  updateStudent
} from '../controllers/studentController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize('admin'), asyncHandler(listStudents));
router.get('/:id', asyncHandler(getStudentById));
router.post('/', authorize('admin'), asyncHandler(createStudent));
router.put('/:id', asyncHandler(updateStudent));
router.delete('/:id', authorize('admin'), asyncHandler(deleteStudent));

export default router;
