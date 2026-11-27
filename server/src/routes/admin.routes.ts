import { Router } from 'express';
import { adminUserUpdateSchema, listQuerySchema, staffCreateSchema } from '@campus/shared';
import { adminOnly, authenticate } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createStaff,
  deleteUser,
  listAuditLogs,
  listUsers,
  updateUser,
} from '../controllers/admin.controller';

const router = Router();

router.use(authenticate, adminOnly);
router.get('/users', validateQuery(listQuerySchema), asyncHandler(listUsers));
router.post('/staff', validateBody(staffCreateSchema), asyncHandler(createStaff));
router.patch('/users/:id', validateBody(adminUserUpdateSchema), asyncHandler(updateUser));
router.delete('/users/:id', asyncHandler(deleteUser));
router.get('/audit-logs', validateQuery(listQuerySchema), asyncHandler(listAuditLogs));

export default router;
