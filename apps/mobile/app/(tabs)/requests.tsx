import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import type { EmergencyRequest, IncidentReport, MedicalRequest } from '@campus/shared';
import { apiErrorMessage, emergencyApi, incidentApi, medicalApi } from '../../src/lib/api';
import { relativeTime } from '../../src/lib/format';
import { ErrorState, Loading, Screen, StatusBadge } from '../../src/components/ui';

type Tab = 'emergency' | 'medical' | 'incidents';

const TABS: { key: Tab; label: string }[] = [
  { key: 'emergency', label: 'Emergencies' },
  { key: 'medical', label: 'Medical' },
  { key: 'incidents', label: 'Incidents' },
];

export default function RequestsScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('emergency');
  const [emergencies, setEmergencies] = useState<EmergencyRequest[]>([]);
  const [medical, setMedical] = useState<MedicalRequest[]>([]);
  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [emergencyRes, medicalRes, incidentRes] = await Promise.all([
        emergencyApi.mine(),
        medicalApi.mine(),
        incidentApi.mine(),
      ]);
      setEmergencies(emergencyRes.data);
      setMedical(medicalRes.data);
      setIncidents(incidentRes.data);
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

  const renderEmergency = () =>
    emergencies.length === 0 ? (
      <Text className="py-8 text-center text-sm text-muted">No emergency requests yet.</Text>
    ) : (
      emergencies.map((request) => (
        <Pressable
          key={request.id}
          onPress={() => router.push(`/emergency/${request.id}`)}
          className="mb-2 rounded-2xl border border-line bg-surface p-4 active:opacity-80"
        >
          <View className="flex-row items-center justify-between gap-2">
            <Text className="flex-1 text-sm font-semibold text-ink">
              {request.type.replace(/_/g, ' ')} · {request.referenceId}
            </Text>
            <StatusBadge status={request.status} />
          </View>
          <Text className="mt-1 text-xs text-muted">
            {request.location.label ?? `${request.location.lat.toFixed(4)}, ${request.location.lng.toFixed(4)}`} ·{' '}
            {relativeTime(request.createdAt)}
          </Text>
        </Pressable>
      ))
    );

  const renderMedical = () =>
    medical.length === 0 ? (
      <Text className="py-8 text-center text-sm text-muted">No medical requests yet.</Text>
    ) : (
      medical.map((request) => (
        <Pressable
          key={request.id}
          onPress={() => router.push(`/medical/${request.id}`)}
          className="mb-2 rounded-2xl border border-line bg-surface p-4 active:opacity-80"
        >
          <View className="flex-row items-center justify-between gap-2">
            <Text className="flex-1 text-sm font-semibold text-ink">
              {request.kind === 'sos' ? 'Medical SOS' : request.kind === 'ambulance' ? 'Ambulance' : 'Medical assistance'} ·{' '}
              {request.referenceId}
            </Text>
            <StatusBadge status={request.status} />
          </View>
          <Text className="mt-1 text-xs text-muted">
            {request.location.label ?? 'Campus'} · {relativeTime(request.createdAt)}
          </Text>
        </Pressable>
      ))
    );

  const renderIncidents = () =>
    incidents.length === 0 ? (
      <Text className="py-8 text-center text-sm text-muted">No incident reports yet.</Text>
    ) : (
      incidents.map((report) => (
        <Pressable
          key={report.id}
          onPress={() => router.push(`/incidents/${report.id}`)}
          className="mb-2 rounded-2xl border border-line bg-surface p-4 active:opacity-80"
        >
          <View className="flex-row items-center justify-between gap-2">
            <Text className="flex-1 text-sm font-semibold text-ink">
              {report.category.replace(/_/g, ' ')} · {report.referenceId}
            </Text>
            <StatusBadge status={report.status} />
          </View>
          <Text className="mt-1 text-xs text-muted">
            {report.location} · {relativeTime(report.createdAt)}
          </Text>
        </Pressable>
      ))
    );

  return (
    <Screen scroll={false}>
      <View className="mb-4 mt-3">
        <Text className="text-2xl font-bold text-ink">My requests</Text>
        <Text className="text-sm text-muted">Track emergency, medical and incident history.</Text>
      </View>

      <View className="mb-4 flex-row rounded-xl border border-line bg-surface p-1">
        {TABS.map((item) => {
          const active = item.key === tab;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              className={`flex-1 items-center rounded-lg py-2 ${active ? 'bg-brand-600' : ''}`}
            >
              <Text className={`text-sm font-semibold ${active ? 'text-white' : 'text-muted'}`}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? <Loading /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}

      {!loading && !error ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          {tab === 'emergency' ? renderEmergency() : null}
          {tab === 'medical' ? renderMedical() : null}
          {tab === 'incidents' ? renderIncidents() : null}
        </ScrollView>
      ) : null}
    </Screen>
  );
}
