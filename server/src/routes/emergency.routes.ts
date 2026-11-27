import { Router } from 'express';
import { emergencyCreateSchema, listQuerySchema, statusUpdateSchema } from '@campus/shared';
import { authenticate, staffOnly, studentOnly } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';
import { createLimiter } from '../middleware/rateLimit';
import { asyncHandler } from '../utils/asyncHandler';
import {
  addEmergencyMessage,
  assignEmergency,
  cancelEmergency,
  createEmergency,
  getEmergency,
  listEmergencies,
  listMyEmergencies,
  updateEmergencyStatus,
} from '../controllers/emergency.controller';

const router = Router();

router.use(authenticate);
router.get('/mine', studentOnly, asyncHandler(listMyEmergencies));
router.get('/', staffOnly, validateQuery(listQuerySchema), asyncHandler(listEmergencies));
router.post('/', studentOnly, createLimiter, validateBody(emergencyCreateSchema), asyncHandler(createEmergency));
router.get('/:id', asyncHandler(getEmergency));
router.post('/:id/cancel', asyncHandler(cancelEmergency));
router.patch('/:id/status', staffOnly, validateBody(statusUpdateSchema), asyncHandler(updateEmergencyStatus));
router.post('/:id/assign', staffOnly, asyncHandler(assignEmergency));
router.post('/:id/messages', asyncHandler(addEmergencyMessage));

export default router;
