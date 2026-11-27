import React, { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import type { IncidentReport } from '@campus/shared';
import { apiErrorMessage, incidentApi } from '../../src/lib/api';
import { formatDateTime, relativeTime } from '../../src/lib/format';
import { Card, ErrorState, InfoRow, InlineError, Loading, PageHeader, Screen, StatusBadge } from '../../src/components/ui';

export default function IncidentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [report, setReport] = useState<IncidentReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const response = await incidentApi.get(String(id));
      setReport(response.data);
      setError(null);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Screen>
      <PageHeader
        title={report ? report.category.replace(/_/g, ' ') : 'Incident report'}
        subtitle={report ? `${report.referenceId} · reported ${formatDateTime(report.createdAt)}` : undefined}
      />

      {loading ? <Loading /> : null}
      {error && !report ? <ErrorState message={error} onRetry={load} /> : null}
      {error && report ? <InlineError message={error} /> : null}

      {report ? (
        <>
          <Card className="mb-3">
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-sm font-semibold text-ink">Status</Text>
              <StatusBadge status={report.status} />
            </View>
            <Text className="text-sm leading-5 text-muted">{report.description}</Text>
            <View className="mt-3">
              <InfoRow label="Happened" value={formatDateTime(report.happenedAt)} />
              <InfoRow label="Location" value={report.location} />
              <InfoRow label="Reported by" value={report.anonymous ? 'Anonymous reporter' : report.student?.name ?? 'You'} />
            </View>
            {report.anonymous ? (
              <Text className="mt-2 text-xs text-muted">
                Your identity is hidden from other students. Campus staff handle this report under safeguarding policy.
              </Text>
            ) : null}
          </Card>

          <Card className="mb-4">
            <Text className="mb-2 text-base font-semibold text-ink">Investigation updates</Text>
            {report.updates.length === 0 ? (
              <Text className="text-sm text-muted">No updates yet. Campus security will add progress here.</Text>
            ) : (
              report.updates.map((update, index) => (
                <View key={`${update.at}-${index}`} className="mb-3 last:mb-0">
                  <Text className="text-sm text-ink">{update.message}</Text>
                  <Text className="mt-0.5 text-[11px] text-muted">
                    {formatDateTime(update.at)}
                    {update.by?.name ? ` · ${update.by.name}` : ''} · {relativeTime(update.at)}
                  </Text>
                </View>
              ))
            )}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
