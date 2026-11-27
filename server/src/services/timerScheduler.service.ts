import { SafetyTimer } from '../models/timer.model';
import { emitToStaff, emitToUser } from './realtime.service';
import { notifyUser } from './notification.service';
import { sendEmail } from './email.service';
import { logAudit } from './audit.service';

export async function handleExpiredTimers() {
  const now = new Date();
  const timers = await SafetyTimer.find({
    status: 'active',
    expiresAt: { $lte: now },
    expiredHandled: false,
  })
    .populate('trustedContact')
    .populate('user', 'name email pushToken');

  for (const timer of timers) {
    const timerId = String(timer._id);
    timer.status = 'expired';
    timer.expiredHandled = true;
    await timer.save();

    const user: any = timer.user;
    const contact: any = timer.trustedContact;
    const where = timer.destination?.trim() || timer.location?.label || 'campus';

    if (user?._id) {
      await notifyUser({
        userId: String(user._id),
        type: 'safety_timer_expired',
        title: 'Safety timer expired',
        message: `Your safety timer expired without a check-in. Your trusted contact${
          contact?.name ? ` (${contact.name})` : ''
        } has been notified.`,
        data: { timerId },
      });
      emitToUser(String(user._id), 'safety-timer:expired', { timerId, at: now.toISOString() });
    }

    if (contact?.email) {
      await sendEmail({
        to: contact.email,
        subject: `Safety alert: ${user?.name ?? 'A student'} did not check in`,
        text: `Hello ${contact.name},\n\n${
          user?.name ?? 'A student'
        } started a campus safety timer for "${where}" and did not check in before it expired.\n\nPlease try to contact them. If you believe they are in danger, contact campus security immediately.\n\nTimer expires: ${timer.expiresAt.toISOString()}`,
      });
    }

    emitToStaff('safety-timer:expired', {
      timerId,
      studentName: user?.name ?? 'Student',
      destination: timer.destination || null,
      expiresAt: timer.expiresAt.toISOString(),
    });

    await logAudit({
      action: 'SAFETY_TIMER_EXPIRED',
      entityType: 'SafetyTimer',
      entityId: timerId,
      meta: { userId: user?._id ? String(user._id) : null, trustedContactId: contact?._id ? String(contact._id) : null },
    });
  }
}

export function startTimerScheduler(intervalMs = 30_000) {
  const interval = setInterval(() => {
    handleExpiredTimers().catch((error) =>
      console.error('[timer-scheduler]', (error as Error).message),
    );
  }, intervalMs);
  interval.unref?.();
  return interval;
}
