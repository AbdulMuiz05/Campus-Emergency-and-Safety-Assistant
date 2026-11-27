import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { AppNotification } from '@campus/shared';
import { apiErrorMessage, notificationApi } from '../src/lib/api';
import { relativeTime } from '../src/lib/format';
import { Button, ErrorState, Loading, PageHeader, Screen } from '../src/components/ui';

function destination(notification: AppNotification): string | null {
  const data = notification.data ?? {};
  if (typeof data.emergencyId === 'string') return `/emergency/${data.emergencyId}`;
  if (typeof data.medicalId === 'string') return `/medical/${data.medicalId}`;
  if (typeof data.incidentId === 'string') return `/incidents/${data.incidentId}`;
  if (typeof data.itemId === 'string') return `/lost-found/${data.itemId}`;
  return null;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await notificationApi.list();
      setItems(response.data.items);
      setUnread(response.data.unreadCount);
      setError(null);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const open = async (notification: AppNotification) => {
    if (!notification.read) {
      try {
        await notificationApi.markRead(notification.id);
        setItems((current) => current.map((item) => (item.id === notification.id ? { ...item, read: true } : item)));
        setUnread((count) => Math.max(0, count - 1));
      } catch {
        // Navigation is more important than the read flag.
      }
    }
    const href = destination(notification);
    if (href) router.push(href as never);
  };

  const markAll = async () => {
    try {
      await notificationApi.markAllRead();
      setItems((current) => current.map((item) => ({ ...item, read: true })));
      setUnread(0);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  return (
    <Screen scroll={false}>
      <PageHeader
        title="Notifications"
        subtitle={unread > 0 ? `You have ${unread} unread notification${unread === 1 ? '' : 's'}.` : 'You are all caught up.'}
        right={
          unread > 0 ? (
            <Pressable onPress={() => void markAll()} accessibilityRole="button" hitSlop={8} className="pt-1">
              <Text className="text-xs font-semibold text-brand-600">Mark all read</Text>
            </Pressable>
          ) : undefined
        }
      />

      {loading ? <Loading /> : null}
      {error && items.length === 0 ? <ErrorState message={error} onRetry={load} /> : null}

      {!loading ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
          {items.length === 0 ? (
            <View className="items-center rounded-2xl border border-dashed border-line bg-surface p-8">
              <Ionicons name="notifications-off-outline" size={28} color="#526170" />
              <Text className="mt-2 text-base font-semibold text-ink">No notifications yet</Text>
              <Text className="mt-1 text-center text-sm text-muted">
                Updates about your requests, alerts and claims appear here.
              </Text>
            </View>
          ) : (
            items.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => void open(item)}
                className={`mb-2 flex-row gap-3 rounded-2xl border bg-surface p-4 active:opacity-80 ${
                  item.read ? 'border-line' : 'border-brand-200'
                }`}
              >
                <View className={`mt-1.5 h-2 w-2 rounded-full ${item.read ? 'bg-line' : 'bg-brand-600'}`} />
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-ink">{item.title}</Text>
                  <Text className="mt-0.5 text-xs leading-4 text-muted">{item.message}</Text>
                  <Text className="mt-1 text-[11px] text-muted">{relativeTime(item.createdAt)}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#8694A5" />
              </Pressable>
            ))
          )}
          {error && items.length > 0 ? <Button label="Retry" variant="outline" onPress={load} /> : null}
        </ScrollView>
      ) : null}
    </Screen>
  );
}
