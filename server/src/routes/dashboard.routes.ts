import { Router } from 'express';
import { authenticate, staffOnly, studentOnly } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { staffDashboard, studentDashboard } from '../controllers/dashboard.controller';

const router = Router();

router.get('/student', authenticate, studentOnly, asyncHandler(studentDashboard));
router.get('/staff', authenticate, staffOnly, asyncHandler(staffDashboard));

export default router;
