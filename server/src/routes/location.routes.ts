import { Router } from 'express';
import { locationCreateSchema } from '@campus/shared';
import { adminOnly, authenticate } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createLocation,
  deleteLocation,
  listLocations,
  updateLocation,
} from '../controllers/location.controller';

const router = Router();

router.use(authenticate);
router.get('/', asyncHandler(listLocations));
router.post('/', adminOnly, validateBody(locationCreateSchema), asyncHandler(createLocation));
router.patch('/:id', adminOnly, validateBody(locationCreateSchema.partial()), asyncHandler(updateLocation));
router.delete('/:id', adminOnly, asyncHandler(deleteLocation));

export default router;
