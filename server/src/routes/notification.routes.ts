import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notification.controller';

const router = Router();

router.use(authenticate);
router.get('/', asyncHandler(listNotifications));
router.post('/read-all', asyncHandler(markAllNotificationsRead));
router.post('/:id/read', asyncHandler(markNotificationRead));

export default router;
