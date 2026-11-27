import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MEDICAL_KINDS, type RequestMessage, type TimelineEntry } from '@campus/shared';
import { apiErrorMessage, emergencyApi, medicalApi } from '../lib/api';
import { formatDateTime, relativeTime } from '../lib/format';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  InfoRow,
  InlineError,
  Loading,
  PageHeader,
  Screen,
  StatusBadge,
} from './ui';

const ACTIVE_STATUSES = ['submitted', 'received', 'assigned', 'en_route', 'arrived'];
const TERMINAL = ['resolved', 'cancelled'];

type Kind = 'emergency' | 'medical';

interface RequestLike {
  id: string;
  referenceId: string;
  description?: string;
  status: string;
  timeline: TimelineEntry[];
  messages?: RequestMessage[];
  assignedTo?: { name: string; phone?: string } | null;
  location: { lat: number; lng: number; label?: string };
  createdAt: string;
  type?: string;
  kind?: string;
}

export function RequestDetailScreen({ kind, id }: { kind: Kind; id: string }) {
  const [request, setRequest] = useState<RequestLike | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const mounted = useRef(true);

  const api = kind === 'emergency' ? emergencyApi : medicalApi;

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const response = await api.get(id);
        if (!mounted.current) return;
        setRequest(response.data as unknown as RequestLike);
        setError(null);
      } catch (err) {
        if (!mounted.current) return;
        setError(apiErrorMessage(err));
      } finally {
        if (mounted.current) setLoading(false);
      }
    },
    [api, id],
  );

  useEffect(() => {
    mounted.current = true;
    void load();
    const interval = setInterval(() => void load(true), 15000);
    return () => {
      mounted.current = false;
      clearInterval(interval);
    };
  }, [load]);

  const sendMessage = async () => {
    const message = draft.trim();
    if (!message) return;
    setSending(true);
    try {
      await api.sendMessage(id, message);
      setDraft('');
      await load(true);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const cancelRequest = () => {
    Alert.alert(
      'Cancel this request?',
      'Only cancel if you no longer need help. Responders are notified.',
      [
        { text: 'Keep request', style: 'cancel' },
        {
          text: 'Cancel request',
          style: 'destructive',
          onPress: async () => {
            setCancelling(true);
            try {
              await api.cancel(id);
              await load(true);
            } catch (err) {
              setError(apiErrorMessage(err));
            } finally {
              setCancelling(false);
            }
          },
        },
      ],
    );
  };

  if (loading && !request) {
    return (
      <Screen>
        <PageHeader title="Request details" />
        <Loading />
      </Screen>
    );
  }

  if (!request) {
    return (
      <Screen>
        <PageHeader title="Request details" />
        <ErrorState message={error ?? 'This request could not be found.'} onRetry={() => void load()} />
      </Screen>
    );
  }

  const title =
    kind === 'emergency'
      ? request.type?.replace(/_/g, ' ') ?? 'Emergency request'
      : MEDICAL_KINDS.find((item) => item.value === request.kind)?.label ?? 'Medical request';
  const canCancel = ACTIVE_STATUSES.includes(request.status);
  const messages = request.messages ?? [];

  return (
    <Screen>
      <PageHeader title={title} subtitle={`${request.referenceId} · ${formatDateTime(request.createdAt)}`} />

      {error ? <InlineError message={error} /> : null}

      <Card className="mb-3">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-sm font-semibold text-ink">Status</Text>
          <StatusBadge status={request.status} />
        </View>
        {request.description ? <Text className="mt-2 text-sm leading-5 text-muted">{request.description}</Text> : null}
        <View className="mt-3">
          <InfoRow
            label="Location"
            value={
              request.location.label ??
              `${request.location.lat.toFixed(5)}, ${request.location.lng.toFixed(5)}`
            }
          />
          <InfoRow
            label="Assigned responder"
            value={request.assignedTo ? `${request.assignedTo.name}${request.assignedTo.phone ? ` · ${request.assignedTo.phone}` : ''}` : 'Waiting for assignment'}
          />
        </View>
        <Text className="mt-2 text-xs text-muted">
          This page updates automatically every 15 seconds. Keep the app open if you are waiting for help.
        </Text>
      </Card>

      <Card className="mb-3">
        <Text className="mb-2 text-base font-semibold text-ink">Timeline</Text>
        {request.timeline.length === 0 ? (
          <Text className="text-sm text-muted">No updates yet.</Text>
        ) : (
          request.timeline.map((entry, index) => (
            <View key={`${entry.at}-${index}`} className="mb-3 flex-row gap-3 last:mb-0">
              <View className="items-center">
                <View className="h-2.5 w-2.5 rounded-full bg-brand-600" />
                {index < request.timeline.length - 1 ? <View className="mt-1 w-px flex-1 bg-line" /> : null}
              </View>
              <View className="flex-1 pb-1">
                <Text className="text-sm font-medium text-ink">
                  {(request.timeline[index].status ?? '').replace(/_/g, ' ')}
                </Text>
                {entry.note ? <Text className="text-xs text-muted">{entry.note}</Text> : null}
                <Text className="mt-0.5 text-[11px] text-muted">
                  {formatDateTime(entry.at)}
                  {entry.by?.name ? ` · ${entry.by.name}` : ''}
                </Text>
              </View>
            </View>
          ))
        )}
      </Card>

      <Card className="mb-3">
        <Text className="mb-2 text-base font-semibold text-ink">Messages</Text>
        {messages.length === 0 ? (
          <Text className="mb-2 text-sm text-muted">
            No messages yet. Messages are visible to you, the responding team and staff.
          </Text>
        ) : (
          messages.map((message) => (
            <View key={message.id} className="mb-2 rounded-xl bg-canvas px-3 py-2">
              <Text className="text-xs font-semibold text-brand-700">
                {message.sender.name} · {relativeTime(message.at)}
              </Text>
              <Text className="mt-0.5 text-sm text-ink">{message.message}</Text>
            </View>
          ))
        )}
        {!TERMINAL.includes(request.status) ? (
          <View className="mt-2 flex-row items-end gap-2">
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Send a message to the responding team…"
              placeholderTextColor="#8694A5"
              multiline
              className="max-h-24 min-h-[44px] flex-1 rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink"
              style={{ textAlignVertical: 'top' }}
            />
            <Pressable
              onPress={() => void sendMessage()}
              disabled={sending || !draft.trim()}
              accessibilityRole="button"
              accessibilityLabel="Send message"
              className={`h-11 w-11 items-center justify-center rounded-xl ${
                sending || !draft.trim() ? 'bg-brand-200' : 'bg-brand-600'
              }`}
            >
              <Ionicons name="send" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        ) : null}
      </Card>

      {canCancel ? (
        <View className="mb-6">
          <Button label="Cancel request" variant="outline" onPress={cancelRequest} loading={cancelling} />
        </View>
      ) : (
        <Badge tone={request.status === 'resolved' ? 'success' : 'neutral'}>
          {request.status === 'resolved' ? 'This request is resolved' : 'This request is closed'}
        </Badge>
      )}
    </Screen>
  );
}
