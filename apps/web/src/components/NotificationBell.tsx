import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import type { AppNotification } from '@campus/shared';
import { notificationApi } from '../lib/api';
import { relativeTime, cn } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { useToast } from '../context/ToastContext';
import { Spinner } from './ui/States';

export function notificationLink(notification: AppNotification, isStaff: boolean): string | null {
  const data = notification.data ?? {};
  if (typeof data.emergencyId === 'string') {
    return isStaff ? `/admin/emergencies/${data.emergencyId}` : `/emergency/${data.emergencyId}`;
  }
  if (typeof data.medicalId === 'string') {
    return isStaff ? `/admin/medical/${data.medicalId}` : `/medical/${data.medicalId}`;
  }
  if (typeof data.incidentId === 'string') {
    return isStaff ? `/admin/incidents/${data.incidentId}` : `/incidents/${data.incidentId}`;
  }
  if (typeof data.itemId === 'string') return `/lost-found/${data.itemId}`;
  if (typeof data.alertId === 'string') return `/alerts/${data.alertId}`;
  return null;
}

export function NotificationBell() {
  const { user } = useAuth();
  const { subscribe } = useRealtime();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await notificationApi.list();
      setItems(response.data.items);
      setUnread(response.data.unreadCount);
    } catch {
      // silent failure keeps the bell usable
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [user?.id]);

  useEffect(() => {
    const unsubscribe = subscribe('notification:new', () => {
      void load(true);
    });
    return unsubscribe;
  }, [subscribe]);

  useEffect(() => {
    if (!open) return;
    void load(true);
    const onClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const markAll = async () => {
    try {
      await notificationApi.markAllRead();
      setItems((current) => current.map((item) => ({ ...item, read: true })));
      setUnread(0);
    } catch {
      toast.error('Could not mark notifications as read.');
    }
  };

  const handleItem = async (notification: AppNotification) => {
    if (!notification.read) {
      try {
        await notificationApi.markRead(notification.id);
        setItems((current) => current.map((item) => (item.id === notification.id ? { ...item, read: true } : item)));
        setUnread((count) => Math.max(0, count - 1));
      } catch {
        // ignore read failure, navigation is more important
      }
    }
    const link = notificationLink(notification, user?.role !== 'student');
    setOpen(false);
    if (link) navigate(link);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'relative rounded-xl border border-line bg-surface p-2.5 text-muted transition hover:bg-canvas hover:text-ink',
          open && 'bg-canvas text-ink',
        )}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" aria-hidden />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-4 top-[4.5rem] z-40 overflow-hidden rounded-2xl border border-line bg-surface shadow-float animate-fade-in sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[min(22rem,calc(100vw-2rem))] sm:rtl:left-0 sm:rtl:right-auto">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-semibold">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => void markAll()}
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading && items.length === 0 && (
              <div className="flex justify-center py-8">
                <Spinner />
              </div>
            )}
            {!loading && items.length === 0 && (
              <p className="px-4 py-8 text-center text-sm text-muted">You are all caught up.</p>
            )}
            {items.slice(0, 8).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => void handleItem(item)}
                className={cn(
                  'flex w-full items-start gap-3 border-b border-line/70 px-4 py-3 text-left transition last:border-0 hover:bg-canvas',
                  !item.read && 'bg-brand-50/40',
                )}
              >
                <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', item.read ? 'bg-line' : 'bg-brand-600')} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink">{item.title}</span>
                  <span className="mt-0.5 block text-xs leading-snug text-muted">{item.message}</span>
                  <span className="mt-1 block text-[11px] text-muted/80">{relativeTime(item.createdAt)}</span>
                </span>
                <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted/60 rtl:rotate-180" aria-hidden />
              </button>
            ))}
          </div>

          <Link
            to={user?.role === 'student' ? '/notifications' : '/admin/notifications'}
            onClick={() => setOpen(false)}
            className="block border-t border-line px-4 py-3 text-center text-sm font-medium text-brand-600 hover:bg-canvas"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
