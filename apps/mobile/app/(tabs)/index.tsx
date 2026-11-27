import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import type { SafetyAlert } from '@campus/shared';
import { useAuth } from '../../src/context/AuthContext';
import { apiErrorMessage, dashboardApi, type RecentRequest, type StudentDashboardData } from '../../src/lib/api';
import { formatCountdown, initials, relativeTime } from '../../src/lib/format';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  InlineError,
  Loading,
  Screen,
  StatusBadge,
} from '../../src/components/ui';

const QUICK_ACTIONS = [
  { key: 'medical', label: 'Medical help', icon: 'medkit-outline' as const, tint: '#087F8C', bg: '#E6F4F5', route: '/medical/new' },
  { key: 'incident', label: 'Report incident', icon: 'warning-outline' as const, tint: '#8A5A00', bg: '#FBF3E2', route: '/incidents/new' },
  { key: 'lost', label: 'Lost & Found', icon: 'search-outline' as const, tint: '#1F5FAE', bg: '#EFF5FC', route: '/lost-found' },
  { key: 'timer', label: 'Safety timer', icon: 'timer-outline' as const, tint: '#167A43', bg: '#E7F4EC', route: '/timer' },
];

export default function HomeScreen() {
  const { user, t } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const response = await dashboardApi.student();
      setData(response.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      const interval = setInterval(() => void load(true), 30000);
      return () => clearInterval(interval);
    }, [load]),
  );

  useFocusEffect(
    useCallback(() => {
      const tick = setInterval(() => setNow(Date.now()), 1000);
      return () => clearInterval(tick);
    }, []),
  );

  const openRecent = (request: RecentRequest) => {
    router.push(request.kind === 'emergency' ? `/emergency/${request.id}` : `/medical/${request.id}`);
  };

  const previewAlerts = data?.alerts ?? [];

  return (
    <Screen scroll={false} padded={false}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(true); }} />}
      >
        <View className="mb-4 mt-3 flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-brand-600">
              <Text className="text-base font-bold text-white">{initials(user?.name)}</Text>
            </View>
            <View>
              <Text className="text-xs text-muted">{t('home.greeting')}</Text>
              <Text className="text-lg font-bold text-ink">{user?.name ?? 'Student'}</Text>
            </View>
          </View>
          <Pressable
            onPress={() => router.push('/notifications')}
            accessibilityRole="button"
            accessibilityLabel={`Notifications${data?.unreadNotifications ? `, ${data.unreadNotifications} unread` : ''}`}
            className="h-11 w-11 items-center justify-center rounded-full border border-line bg-surface"
          >
            <Ionicons name="notifications-outline" size={22} color="#17212B" />
            {(data?.unreadNotifications ?? 0) > 0 ? (
              <View className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-danger-500" />
            ) : null}
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.push('/emergency/new')}
          accessibilityRole="button"
          accessibilityLabel="Emergency SOS. Tap to send your location to campus security."
          className="mb-3 rounded-2xl bg-danger-500 p-5 active:opacity-90"
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <View className="mb-2 flex-row items-center gap-2">
                <Ionicons name="alert-circle" size={22} color="#FFFFFF" />
                <Text className="text-lg font-bold text-white">{t('home.sos')}</Text>
              </View>
              <Text className="text-sm leading-5 text-white/90">{t('home.sosHint')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={26} color="#FFFFFF" />
          </View>
        </Pressable>

        {data?.activeEmergency ? (
          <Pressable
            onPress={() => router.push(`/emergency/${data.activeEmergency!.id}`)}
            className="mb-3 rounded-2xl border border-danger-100 bg-danger-50 p-4"
          >
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-sm font-semibold text-danger-700">
                  Active emergency · {data.activeEmergency.referenceId}
                </Text>
                <Text className="mt-0.5 text-xs text-muted">
                  {relativeTime(data.activeEmergency.createdAt)} · {data.activeEmergency.type.replace(/_/g, ' ')}
                </Text>
              </View>
              <StatusBadge status={data.activeEmergency.status} />
            </View>
          </Pressable>
        ) : null}

        {data?.activeMedical ? (
          <Pressable
            onPress={() => router.push(`/medical/${data.activeMedical!.id}`)}
            className="mb-3 rounded-2xl border border-teal-100 bg-teal-50 p-4"
          >
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-sm font-semibold text-teal-700">
                  Active medical request · {data.activeMedical.referenceId}
                </Text>
                <Text className="mt-0.5 text-xs text-muted">{relativeTime(data.activeMedical.createdAt)}</Text>
              </View>
              <StatusBadge status={data.activeMedical.status} />
            </View>
          </Pressable>
        ) : null}

        {data?.activeTimer ? (
          <Pressable
            onPress={() => router.push('/timer')}
            className="mb-3 flex-row items-center justify-between rounded-2xl border border-success-100 bg-success-50 p-4"
          >
            <View className="flex-row items-center gap-2">
              <Ionicons name="timer-outline" size={20} color="#167A43" />
              <View>
                <Text className="text-sm font-semibold text-success-700">{t('home.activeTimer')}</Text>
                <Text className="text-xs text-muted">{data.activeTimer.destination ?? 'Check in before it expires'}</Text>
              </View>
            </View>
            <Text className="text-base font-bold text-success-700">
              {formatCountdown(new Date(data.activeTimer.expiresAt).getTime() - now)}
            </Text>
          </Pressable>
        ) : null}

        <Text className="mb-2 mt-2 text-base font-semibold text-ink">{t('home.quick')}</Text>
        <View className="mb-5 flex-row flex-wrap justify-between gap-y-3">
          {QUICK_ACTIONS.map((action) => (
            <Pressable
              key={action.key}
              onPress={() => router.push(action.route as never)}
              accessibilityRole="button"
              className="w-[48%] rounded-2xl border border-line bg-surface p-4 active:opacity-80"
            >
              <View className="mb-3 h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: action.bg }}>
                <Ionicons name={action.icon} size={20} color={action.tint} />
              </View>
              <Text className="text-sm font-semibold text-ink">{action.label}</Text>
            </Pressable>
          ))}
        </View>

        {error ? <InlineError message={error} /> : null}

        {loading && !data ? (
          <Loading />
        ) : (
          <>
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-base font-semibold text-ink">{t('home.recent')}</Text>
              <Pressable onPress={() => router.push('/(tabs)/requests')} accessibilityRole="link">
                <Text className="text-sm font-semibold text-brand-600">{t('home.viewAll')}</Text>
              </Pressable>
            </View>
            {(data?.recentRequests.length ?? 0) === 0 ? (
              <Card className="mb-4">
                <Text className="text-sm text-muted">No requests yet. Use an action above if you need help.</Text>
              </Card>
            ) : (
              <View className="mb-4 gap-2">
                {data?.recentRequests.map((request) => (
                  <Pressable
                    key={`${request.kind}-${request.id}`}
                    onPress={() => openRecent(request)}
                    className="flex-row items-center justify-between rounded-2xl border border-line bg-surface p-4 active:opacity-80"
                  >
                    <View className="flex-1 pr-3">
                      <Text className="text-sm font-semibold text-ink">
                        {request.title}
                        <Text className="text-xs font-normal text-muted"> · {request.referenceId}</Text>
                      </Text>
                      <Text className="mt-0.5 text-xs text-muted">{relativeTime(request.createdAt)}</Text>
                    </View>
                    <StatusBadge status={request.status} />
                  </Pressable>
                ))}
              </View>
            )}

            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-base font-semibold text-ink">{t('home.alerts')}</Text>
              <Pressable onPress={() => router.push('/(tabs)/alerts')} accessibilityRole="link">
                <Text className="text-sm font-semibold text-brand-600">{t('home.viewAll')}</Text>
              </Pressable>
            </View>
            {previewAlerts.length === 0 ? (
              <Card>
                <Text className="text-sm text-muted">There are no active safety alerts right now.</Text>
              </Card>
            ) : (
              <View className="gap-2">
                {previewAlerts.map((alert: SafetyAlert) => (
                  <View key={alert.id} className="rounded-2xl border border-line bg-surface p-4">
                    <View className="mb-1 flex-row items-center justify-between gap-2">
                      <Text className="flex-1 text-sm font-semibold text-ink">{alert.title}</Text>
                      <Badge tone={alert.severity === 'critical' ? 'danger' : alert.severity === 'warning' ? 'warning' : 'info'}>
                        {alert.severity}
                      </Badge>
                    </View>
                    <Text className="text-xs leading-5 text-muted" numberOfLines={2}>
                      {alert.description}
                    </Text>
                    <Text className="mt-1 text-[11px] text-muted">{relativeTime(alert.publishedAt)}</Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
