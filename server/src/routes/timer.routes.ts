import { Router } from 'express';
import { timerCheckInSchema, timerCreateSchema } from '@campus/shared';
import { authenticate } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  checkInTimer,
  createTimer,
  extendTimer,
  getActiveTimer,
  listMyTimers,
} from '../controllers/timer.controller';

const router = Router();

router.use(authenticate);
router.get('/active', asyncHandler(getActiveTimer));
router.get('/mine', asyncHandler(listMyTimers));
router.post('/', validateBody(timerCreateSchema), asyncHandler(createTimer));
router.post('/:id/check-in', validateBody(timerCheckInSchema), asyncHandler(checkInTimer));
router.post('/:id/extend', asyncHandler(extendTimer));

export default router;
