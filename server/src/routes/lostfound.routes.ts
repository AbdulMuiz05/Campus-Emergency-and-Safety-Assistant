import { Router } from 'express';
import { claimCreateSchema, itemCreateSchema, listQuerySchema } from '@campus/shared';
import { authenticate } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';
import { createLimiter } from '../middleware/rateLimit';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createItem,
  deleteItem,
  getItem,
  listItems,
  listMyItems,
  updateItem,
} from '../controllers/lostfound.controller';
import { createClaim } from '../controllers/claim.controller';

const router = Router();

router.use(authenticate);
router.get('/mine', asyncHandler(listMyItems));
router.get('/', validateQuery(listQuerySchema), asyncHandler(listItems));
router.post('/', createLimiter, validateBody(itemCreateSchema), asyncHandler(createItem));
router.post('/:id/claims', validateBody(claimCreateSchema), asyncHandler(createClaim));
router.get('/:id', asyncHandler(getItem));
router.patch('/:id', validateBody(itemCreateSchema.partial()), asyncHandler(updateItem));
router.delete('/:id', asyncHandler(deleteItem));

export default router;
