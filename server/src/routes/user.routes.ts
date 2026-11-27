import { Router } from 'express';
import { updateProfileSchema } from '@campus/shared';
import { authenticate, staffOnly } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { savePushToken, staffDirectory, updateMe } from '../controllers/user.controller';

const router = Router();

router.use(authenticate);
router.patch('/me', validateBody(updateProfileSchema), asyncHandler(updateMe));
router.post('/me/push-token', asyncHandler(savePushToken));
router.get('/staff', staffOnly, asyncHandler(staffDirectory));

export default router;
