import React, { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { formatDateTime, relativeTime } from '../../src/lib/format';
import { apiErrorMessage, lostFoundApi, type ItemDetail } from '../../src/lib/api';
import { useAuth } from '../../src/context/AuthContext';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Field,
  InfoRow,
  InlineError,
  Loading,
  PageHeader,
  Screen,
} from '../../src/components/ui';

export default function LostFoundDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [item, setItem] = useState<ItemDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claimMessage, setClaimMessage] = useState('');
  const [claimAnswer, setClaimAnswer] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await lostFoundApi.get(String(id));
      setItem(response.data);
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

  const submitClaim = async () => {
    setClaimError(null);
    if (claimMessage.trim().length < 10) return setClaimError('Describe why this item is yours (at least 10 characters).');
    setClaiming(true);
    try {
      const response = await lostFoundApi.claim(String(id), {
        message: claimMessage.trim(),
        answer: claimAnswer.trim() || undefined,
      });
      const claim = response.data;
      router.replace({
        pathname: '/success',
        params: {
          kind: 'claim',
          id: String(id),
          referenceId: item?.referenceId ?? claim.itemName ?? '',
          status: claim.status,
        },
      });
    } catch (err) {
      setClaimError(apiErrorMessage(err));
    } finally {
      setClaiming(false);
    }
  };

  if (loading) {
    return (
      <Screen>
        <PageHeader title="Item details" />
        <Loading />
      </Screen>
    );
  }

  if (!item) {
    return (
      <Screen>
        <PageHeader title="Item details" />
        <ErrorState message={error ?? 'This item could not be found.'} onRetry={load} />
      </Screen>
    );
  }

  const isMine = item.reportedBy?.id === user?.id;
  const canClaim = item.status === 'available' && !isMine && !item.myClaim;

  return (
    <Screen>
      <PageHeader title={item.name} subtitle={`${item.referenceId} · ${relativeTime(item.createdAt)}`} />

      {error ? <InlineError message={error} /> : null}

      <Card className="mb-3">
        <View className="mb-2 flex-row items-center justify-between gap-2">
          <Badge tone={item.type === 'lost' ? 'warning' : 'success'}>{item.type === 'lost' ? 'Lost' : 'Found'}</Badge>
          <Badge tone={item.status === 'available' ? 'info' : item.status === 'returned' ? 'success' : 'neutral'}>
            {item.status.replace(/_/g, ' ')}
          </Badge>
        </View>
        <Text className="text-sm leading-5 text-muted">{item.description}</Text>
        <View className="mt-3">
          <InfoRow label="Category" value={item.category} />
          {item.color ? <InfoRow label="Colour" value={item.color} /> : null}
          {item.brand ? <InfoRow label="Brand" value={item.brand} /> : null}
          <InfoRow label={item.type === 'lost' ? 'Last seen' : 'Found at'} value={item.location} />
          {item.currentLocation ? <InfoRow label="Current location" value={item.currentLocation} /> : null}
          <InfoRow label="Reported" value={formatDateTime(item.occurredAt)} />
          {item.contactPreference ? <InfoRow label="Contact" value={item.contactPreference} /> : null}
          <InfoRow label="Reports" value={`${item.claimCount} claim${item.claimCount === 1 ? '' : 's'}`} />
        </View>
        {isMine ? <Text className="mt-2 text-xs text-muted">You reported this item. Staff will contact you if it is returned.</Text> : null}
      </Card>

      {item.myClaim ? (
        <Card className="mb-4">
          <View className="mb-1 flex-row items-center justify-between">
            <Text className="text-sm font-semibold text-ink">Your claim</Text>
            <Badge tone={item.myClaim.status === 'approved' ? 'success' : item.myClaim.status === 'rejected' ? 'danger' : 'warning'}>
              {item.myClaim.status}
            </Badge>
          </View>
          <Text className="text-sm text-muted">{item.myClaim.message}</Text>
          {item.myClaim.reviewNote ? (
            <Text className="mt-2 text-xs text-muted">Staff note: {item.myClaim.reviewNote}</Text>
          ) : null}
        </Card>
      ) : null}

      {canClaim ? (
        <Card className="mb-4">
          <Text className="mb-1 text-base font-semibold text-ink">This is my item</Text>
          <Text className="mb-3 text-xs text-muted">Explain why it belongs to you. Staff verify claims before returning items.</Text>
          {claimError ? <InlineError message={claimError} /> : null}
          <Field
            label="Why is this item yours?"
            value={claimMessage}
            onChangeText={setClaimMessage}
            placeholder="Describe identifying details staff can verify."
            multiline
          />
          <Field
            label="Identifying detail"
            optional
            value={claimAnswer}
            onChangeText={setClaimAnswer}
            placeholder="e.g. Serial number, name inside, lock screen photo"
          />
          <Button label="Submit claim" onPress={submitClaim} loading={claiming} />
        </Card>
      ) : !isMine && !item.myClaim ? (
        <Text className="mb-4 text-center text-xs text-muted">
          This item is no longer available to claim. Contact campus security if you believe it is yours.
        </Text>
      ) : null}
    </Screen>
  );
}
