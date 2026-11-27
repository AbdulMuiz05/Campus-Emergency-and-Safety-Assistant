import { Router } from 'express';
import { incidentCreateSchema, incidentUpdateSchema, listQuerySchema } from '@campus/shared';
import { authenticate, staffOnly } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';
import { createLimiter } from '../middleware/rateLimit';
import { asyncHandler } from '../utils/asyncHandler';
import {
  addIncidentUpdate,
  createIncident,
  getIncident,
  listIncidents,
  listMyIncidents,
} from '../controllers/incident.controller';

const router = Router();

router.use(authenticate);
router.get('/mine', asyncHandler(listMyIncidents));
router.get('/', staffOnly, validateQuery(listQuerySchema), asyncHandler(listIncidents));
router.post('/', createLimiter, validateBody(incidentCreateSchema), asyncHandler(createIncident));
router.get('/:id', asyncHandler(getIncident));
router.post('/:id/updates', staffOnly, validateBody(incidentUpdateSchema), asyncHandler(addIncidentUpdate));

export default router;
