import { Router } from 'express';
import { listQuerySchema, medicalCreateSchema, statusUpdateSchema } from '@campus/shared';
import { authenticate, staffOnly, studentOnly } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';
import { createLimiter } from '../middleware/rateLimit';
import { asyncHandler } from '../utils/asyncHandler';
import {
  addMedicalMessage,
  assignMedicalRequest,
  cancelMedicalRequest,
  createMedicalRequest,
  getMedicalRequest,
  listMedicalRequests,
  listMyMedicalRequests,
  updateMedicalStatus,
} from '../controllers/medical.controller';

const router = Router();

router.use(authenticate);
router.get('/mine', studentOnly, asyncHandler(listMyMedicalRequests));
router.get('/', staffOnly, validateQuery(listQuerySchema), asyncHandler(listMedicalRequests));
router.post('/', studentOnly, createLimiter, validateBody(medicalCreateSchema), asyncHandler(createMedicalRequest));
router.get('/:id', asyncHandler(getMedicalRequest));
router.post('/:id/cancel', asyncHandler(cancelMedicalRequest));
router.patch('/:id/status', staffOnly, validateBody(statusUpdateSchema), asyncHandler(updateMedicalStatus));
router.post('/:id/assign', staffOnly, asyncHandler(assignMedicalRequest));
router.post('/:id/messages', asyncHandler(addMedicalMessage));

export default router;
