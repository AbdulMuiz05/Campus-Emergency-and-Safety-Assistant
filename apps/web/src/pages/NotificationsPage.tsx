import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  BellOff,
  CheckCheck,
  ChevronRight,
  HeartPulse,
  PackageSearch,
  ShieldAlert,
  Siren,
  Timer,
  TriangleAlert,
} from 'lucide-react';
import type { AppNotification } from '@campus/shared';
import { apiErrorMessage, notificationApi } from '../lib/api';
import { useFetch } from '../lib/useFetch';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { useToast } from '../context/ToastContext';
import { relativeTime } from '../lib/utils';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { FilterTabs } from '../components/ui/Controls';
import { EmptyState, ErrorState, SkeletonLine } from '../components/ui/States';
import { notificationLink } from '../components/NotificationBell';

const TYPE_ICONS: Record<string, { icon: typeof Bell; tint: string }> = {
  emergency: { icon: Siren, tint: 'bg-danger-50 text-danger' },
  medical: { icon: HeartPulse, tint: 'bg-teal-50 text-teal-700' },
  incident: { icon: TriangleAlert, tint: 'bg-warning-50 text-warning-700' },
  alert: { icon: ShieldAlert, tint: 'bg-brand-50 text-brand-700' },
  claim: { icon: PackageSearch, tint: 'bg-brand-50 text-brand-700' },
  claim_status: { icon: PackageSearch, tint: 'bg-success-50 text-success-700' },
  safety_timer: { icon: Timer, tint: 'bg-warning-50 text-warning-700' },
};

export function NotificationsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { subscribe } = useRealtime();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const { data, setData, loading, error, refresh } = useFetch(
    async () => (await notificationApi.list()).data,
    [],
  );

  useEffect(() => {
    const unsubscribe = subscribe('notification:new', () => void refresh(true));
    return unsubscribe;
  }, [subscribe, refresh]);

  const items = data?.items ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  const visible = useMemo(
    () => (filter === 'unread' ? items.filter((item) => !item.read) : items),
    [items, filter],
  );

  const markRead = async (notification: AppNotification, navigateTo?: string | null) => {
    if (!notification.read) {
      try {
        await notificationApi.markRead(notification.id);
        setData((current) =>
          current
            ? {
                items: current.items.map((item) =>
                  item.id === notification.id ? { ...item, read: true } : item,
                ),
                unreadCount: Math.max(0, current.unreadCount - 1),
              }
            : current,
        );
      } catch {
        // navigation and display remain usable if the read flag fails
      }
    }
    if (navigateTo) navigate(navigateTo);
  };

  const markAll = async () => {
    try {
      await notificationApi.markAllRead();
      setData((current) =>
        current
          ? { items: current.items.map((item) => ({ ...item, read: true })), unreadCount: 0 }
          : current,
      );
      toast.success('All notifications marked as read.');
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notifications"
        subtitle={
          unreadCount > 0
            ? `You have ${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}.`
            : 'Updates about your requests, alerts and claims appear here.'
        }
        back={user?.role === 'student' ? '/home' : '/admin'}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void markAll()}
            disabled={unreadCount === 0}
            icon={<CheckCheck className="h-4 w-4" />}
          >
            Mark all read
          </Button>
        }
      />

      <div className="space-y-4">
        <FilterTabs
          ariaLabel="Notification filter"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All', count: items.length },
            { value: 'unread', label: 'Unread', count: unreadCount },
          ]}
        />

        {loading && !data ? (
          <div className="card p-5">
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex gap-3">
                  <div className="skeleton h-9 w-9 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <SkeletonLine className="h-4 w-1/3" />
                    <SkeletonLine className="h-3.5 w-4/5" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : error && !data ? (
          <ErrorState message={error} onRetry={() => void refresh()} />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={filter === 'unread' ? BellOff : Bell}
            title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            description={
              filter === 'unread'
                ? 'You are all caught up.'
                : 'When campus staff update your requests or send safety alerts, they will appear here.'
            }
          />
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {visible.map((notification) => {
              const meta = TYPE_ICONS[notification.type] ?? { icon: Bell, tint: 'bg-canvas text-muted' };
              const Icon = meta.icon;
              const link = notificationLink(notification, user?.role !== 'student');
              return (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => void markRead(notification, link)}
                    className={`flex w-full items-start gap-3 px-4 py-4 text-left transition hover:bg-canvas sm:px-5 ${
                      notification.read ? '' : 'bg-brand-50/30'
                    }`}
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.tint}`}>
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-ink">{notification.title}</span>
                        {!notification.read && (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" aria-label="Unread" />
                        )}
                      </span>
                      <span className="mt-0.5 block whitespace-pre-wrap text-sm leading-relaxed text-muted">
                        {notification.message}
                      </span>
                      <span className="mt-1 block text-[11px] text-muted/80">{relativeTime(notification.createdAt)}</span>
                    </span>
                    {link && (
                      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted/60 rtl:rotate-180" aria-hidden />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
