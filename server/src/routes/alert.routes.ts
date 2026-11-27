import { Router } from 'express';
import { alertCreateSchema } from '@campus/shared';
import { adminOnly, authenticate } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createAlert,
  deleteAlert,
  getAlert,
  listAlerts,
  markAlertRead,
  updateAlert,
} from '../controllers/alert.controller';

const router = Router();

router.use(authenticate);
router.get('/', asyncHandler(listAlerts));
router.get('/:id', asyncHandler(getAlert));
router.post('/:id/read', asyncHandler(markAlertRead));
router.post('/', adminOnly, validateBody(alertCreateSchema), asyncHandler(createAlert));
router.patch('/:id', adminOnly, validateBody(alertCreateSchema.partial()), asyncHandler(updateAlert));
router.delete('/:id', adminOnly, asyncHandler(deleteAlert));

export default router;
