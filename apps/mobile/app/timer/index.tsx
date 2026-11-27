import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { SafetyTimer, TrustedContact } from '@campus/shared';
import { apiErrorMessage, contactApi, timerApi } from '../../src/lib/api';
import { formatCountdown, formatDateTime } from '../../src/lib/format';
import {
  Button,
  Card,
  ChipGroup,
  ErrorState,
  Field,
  InlineError,
  Loading,
  PageHeader,
  Screen,
} from '../../src/components/ui';

const DURATIONS = [10, 15, 30, 60].map((minutes) => ({ value: String(minutes), label: `${minutes} min` }));

export default function SafetyTimerScreen() {
  const [timer, setTimer] = useState<SafetyTimer | null>(null);
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [duration, setDuration] = useState('30');
  const [destination, setDestination] = useState('');
  const [contactId, setContactId] = useState<string>('');
  const [shareLocation, setShareLocation] = useState(true);
  const [starting, setStarting] = useState(false);
  const [acting, setActing] = useState(false);
  const [now, setNow] = useState(Date.now());
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    try {
      const [activeRes, contactsRes] = await Promise.all([
        timerApi.active(),
        contactApi.list().catch(() => ({ data: [] as TrustedContact[] })),
      ]);
      setTimer(activeRes.data);
      setContacts(contactsRes.data);
      setError(null);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    tick.current = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      if (tick.current) clearInterval(tick.current);
    };
  }, [load]);

  const start = async () => {
    setError(null);
    setStarting(true);
    try {
      const response = await timerApi.create({
        durationMinutes: Number(duration),
        destination: destination.trim() || undefined,
        trustedContactId: contactId || undefined,
        shareLocation,
      });
      setTimer(response.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setStarting(false);
    }
  };

  const checkIn = async (status: 'completed' | 'cancelled') => {
    if (!timer) return;
    setActing(true);
    try {
      await timerApi.checkIn(timer.id, status);
      setTimer(null);
      await load();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setActing(false);
    }
  };

  const extend = async () => {
    if (!timer) return;
    setActing(true);
    try {
      const response = await timerApi.extend(timer.id, 10);
      setTimer(response.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setActing(false);
    }
  };

  const cancelActive = () => {
    Alert.alert('Cancel safety timer?', 'Your trusted contact will not be alerted when the timer ends.', [
      { text: 'Keep running', style: 'cancel' },
      { text: 'Cancel timer', style: 'destructive', onPress: () => void checkIn('cancelled') },
    ]);
  };

  return (
    <Screen>
      <PageHeader title="Safety timer" subtitle="If you do not check in before it ends, your trusted contact is alerted." />

      {error ? <InlineError message={error} /> : null}
      {loading ? <Loading /> : null}

      {!loading && timer ? (
        <>
          <Card className="mb-3 items-center py-8">
            <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-success-50">
              <Ionicons name="timer-outline" size={26} color="#167A43" />
            </View>
            <Text className="text-xs uppercase tracking-wide text-muted">Time remaining</Text>
            <Text className="mt-1 text-4xl font-bold text-ink">
              {formatCountdown(new Date(timer.expiresAt).getTime() - now)}
            </Text>
            <Text className="mt-2 text-xs text-muted">
              Ends at {formatDateTime(timer.expiresAt)}
              {timer.destination ? ` · ${timer.destination}` : ''}
            </Text>
            {timer.trustedContact ? (
              <Text className="mt-1 text-xs text-muted">Alerting {timer.trustedContact.name}</Text>
            ) : (
              <Text className="mt-1 text-xs text-muted">No trusted contact selected</Text>
            )}
          </Card>

          <Button label="I am safe" onPress={() => void checkIn('completed')} loading={acting} />
          <View className="mt-2 flex-row gap-2">
            <Button label="Extend 10 min" variant="outline" className="flex-1" onPress={() => void extend()} disabled={acting} />
            <Button label="Cancel" variant="ghost" className="flex-1" onPress={cancelActive} disabled={acting} />
          </View>
          <Text className="mt-4 text-center text-xs text-muted">
            If the timer expires without a check-in, your trusted contact is notified and staff can review the trip
            details under campus policy.
          </Text>
        </>
      ) : null}

      {!loading && !timer ? (
        <>
          <ChipGroup label="Duration" options={DURATIONS} value={duration} onChange={setDuration} columns={2} />
          <Field
            label="Destination or trip details"
            optional
            value={destination}
            onChangeText={setDestination}
            placeholder="e.g. Walking from Library to Hostel B"
          />

          {contacts.length > 0 ? (
            <View className="mb-4">
              <Text className="mb-2 text-sm font-medium text-ink">Trusted contact</Text>
              <View className="flex-row flex-wrap gap-2">
                <Pressable
                  onPress={() => setContactId('')}
                  className={`rounded-full border px-3.5 py-2 ${
                    contactId === '' ? 'border-brand-600 bg-brand-50' : 'border-line bg-surface'
                  }`}
                >
                  <Text className={`text-xs font-semibold ${contactId === '' ? 'text-brand-700' : 'text-muted'}`}>
                    No contact
                  </Text>
                </Pressable>
                {contacts.map((contact) => (
                  <Pressable
                    key={contact.id}
                    onPress={() => setContactId(contact.id)}
                    className={`rounded-full border px-3.5 py-2 ${
                      contactId === contact.id ? 'border-brand-600 bg-brand-50' : 'border-line bg-surface'
                    }`}
                  >
                    <Text className={`text-xs font-semibold ${contactId === contact.id ? 'text-brand-700' : 'text-muted'}`}>
                      {contact.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <View className="mb-4 flex-row items-center justify-between rounded-xl border border-line bg-surface px-4 py-3">
            <View className="flex-1 pr-3">
              <Text className="text-sm font-medium text-ink">Share my location</Text>
              <Text className="text-xs text-muted">Include your latest location if the timer expires.</Text>
            </View>
            <Switch
              value={shareLocation}
              onValueChange={setShareLocation}
              trackColor={{ true: '#1F5FAE', false: '#CBD5E1' }}
              accessibilityLabel="Share my location with this contact"
            />
          </View>

          <Button label="Start safety timer" onPress={start} loading={starting} />
        </>
      ) : null}

      {!loading && !error && !timer && contacts.length === 0 ? (
        <Text className="mt-4 text-center text-xs text-muted">
          Add trusted contacts from the web app to get alerts when a timer expires.
        </Text>
      ) : null}
    </Screen>
  );
}
