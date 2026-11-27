import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { SafetyAlert } from '@campus/shared';
import { alertApi, apiErrorMessage } from '../../src/lib/api';
import { relativeTime } from '../../src/lib/format';
import { Badge, ErrorState, Loading, Screen } from '../../src/components/ui';

const SEVERITY_TONE = { critical: 'danger', warning: 'warning', info: 'info' } as const;

export default function AlertsScreen() {
  const [alerts, setAlerts] = useState<SafetyAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const response = await alertApi.list();
      setAlerts(response.data);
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
    }, [load]),
  );

  const open = async (alert: SafetyAlert) => {
    if (!alert.read) {
      try {
        await alertApi.markRead(alert.id);
        setAlerts((current) => current.map((item) => (item.id === alert.id ? { ...item, read: true } : item)));
      } catch {
        // Reading the alert should not block viewing it.
      }
    }
  };

  return (
    <Screen scroll={false}>
      <View className="mb-4 mt-3">
        <Text className="text-2xl font-bold text-ink">Safety alerts</Text>
        <Text className="text-sm text-muted">Official updates from campus security and administration.</Text>
      </View>

      {loading ? <Loading /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}

      {!loading && !error ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          {alerts.length === 0 ? (
            <View className="items-center rounded-2xl border border-dashed border-line bg-surface p-8">
              <Text className="text-base font-semibold text-ink">You are all caught up</Text>
              <Text className="mt-1 text-center text-sm text-muted">There are no active safety alerts right now.</Text>
            </View>
          ) : (
            alerts.map((alert) => (
              <View
                key={alert.id}
                className={`mb-3 rounded-2xl border bg-surface p-4 ${
                  alert.read ? 'border-line' : 'border-brand-200'
                }`}
              >
                <View className="mb-1 flex-row items-start justify-between gap-2">
                  <Text className="flex-1 text-base font-semibold text-ink">{alert.title}</Text>
                  <Badge tone={SEVERITY_TONE[alert.severity]}>{alert.severity}</Badge>
                </View>
                <Text className="text-sm leading-5 text-muted">{alert.description}</Text>
                <View className="mt-2 flex-row items-center justify-between">
                  <Text className="text-[11px] text-muted">
                    {alert.category.replace(/_/g, ' ')} · {relativeTime(alert.publishedAt)}
                  </Text>
                  {!alert.read ? (
                    <Text
                      onPress={() => void open(alert)}
                      className="text-xs font-semibold text-brand-600"
                      accessibilityRole="button"
                    >
                      Mark as read
                    </Text>
                  ) : (
                    <Text className="text-xs text-muted">Read</Text>
                  )}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      ) : null}
    </Screen>
  );
}
