import type { Role } from '@campus/shared';
import { Notification } from '../models/notification.model';
import { User } from '../models/user.model';
import { notificationPublic } from '../utils/serializers';
import { emitToUser } from './realtime.service';
import { sendPush } from './push.service';

interface NotifyInput {
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
}

export async function notifyUser(input: NotifyInput) {
  const doc = await Notification.create({
    user: input.userId,
    type: input.type,
    title: input.title,
    message: input.message,
    data: input.data ?? {},
  });
  emitToUser(input.userId, 'notification:new', notificationPublic(doc));
  try {
    const user = await User.findById(input.userId).select('pushToken');
    if (user?.pushToken) {
      await sendPush(user.pushToken, input.title, input.message, input.data);
    }
  } catch (error) {
    console.warn('[notifications] Push failed:', (error as Error).message);
  }
  return doc;
}

export async function notifyStaff(input: {
  roles?: Role[];
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
}) {
  const roles = input.roles ?? ['security', 'medical', 'admin'];
  const staff = await User.find({ role: { $in: roles }, isActive: true }).select('_id').lean();
  await Promise.all(
    staff.map((user) =>
      notifyUser({
        userId: String(user._id),
        type: input.type,
        title: input.title,
        message: input.message,
        data: input.data,
      }),
    ),
  );
}

export async function notifyAllStudents(input: {
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
}) {
  const students = await User.find({ role: 'student', isActive: true }).select('_id').lean();
  await Promise.all(
    students.map((user) =>
      notifyUser({
        userId: String(user._id),
        type: input.type,
        title: input.title,
        message: input.message,
        data: input.data,
      }),
    ),
  );
}
