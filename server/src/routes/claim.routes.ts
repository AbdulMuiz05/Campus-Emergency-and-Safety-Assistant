import { Router } from 'express';
import { claimReviewSchema, listQuerySchema } from '@campus/shared';
import { adminOnly, authenticate, staffOnly } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { listClaims, listMyClaims, reviewClaim } from '../controllers/claim.controller';

const router = Router();

router.use(authenticate);
router.get('/mine', asyncHandler(listMyClaims));
router.get('/', staffOnly, validateQuery(listQuerySchema), asyncHandler(listClaims));
router.patch('/:id/review', adminOnly, validateBody(claimReviewSchema), asyncHandler(reviewClaim));

export default router;
