import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { STATUS_META } from '@campus/shared';
import { formatDateTime } from '../src/lib/format';
import { Badge, Button, Card, Screen } from '../src/components/ui';

type Kind = 'emergency' | 'medical' | 'incident' | 'lost' | 'found' | 'claim';

const COPY: Record<Kind, { title: string; message: string; route: (id: string) => string; action: string }> = {
  emergency: {
    title: 'Emergency request sent',
    message: 'Campus security has received your emergency and is coordinating help.',
    route: (id) => `/emergency/${id}`,
    action: 'View Request Status',
  },
  medical: {
    title: 'Medical request sent',
    message: 'Campus medical staff have received your request and are coordinating a response.',
    route: (id) => `/medical/${id}`,
    action: 'View Request Status',
  },
  incident: {
    title: 'Incident reported',
    message: 'Campus security will review your report and add updates as the investigation progresses.',
    route: (id) => `/incidents/${id}`,
    action: 'View Incident Status',
  },
  lost: {
    title: 'Lost item reported',
    message: 'Your lost item report has been submitted. We will notify you if a match is found.',
    route: (id) => `/lost-found/${id}`,
    action: 'View Item',
  },
  found: {
    title: 'Found item reported',
    message: 'Thank you for helping the campus community. Staff will review the report.',
    route: (id) => `/lost-found/${id}`,
    action: 'View Item',
  },
  claim: {
    title: 'Claim submitted',
    message: 'Your claim has been submitted. Staff will verify the details and update you.',
    route: (id) => `/lost-found/${id}`,
    action: 'View Item',
  },
};

export default function SuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ kind?: string; id?: string; referenceId?: string; status?: string }>();
  const kind = (Object.keys(COPY).includes(String(params.kind)) ? params.kind : 'emergency') as Kind;
  const copy = COPY[kind];
  const id = String(params.id ?? '');
  const referenceId = params.referenceId ? String(params.referenceId) : undefined;
  const status = params.status ? String(params.status) : undefined;
  const meta = status ? STATUS_META[status] : undefined;

  return (
    <Screen>
      <View className="flex-1 items-center justify-center py-8">
        <View className="mb-5 h-20 w-20 items-center justify-center rounded-full bg-success-50">
          <Ionicons name="checkmark-circle" size={54} color="#167A43" />
        </View>
        <Text className="text-center text-2xl font-bold text-ink">{copy.title}</Text>
        <Text className="mt-2 max-w-sm text-center text-sm leading-5 text-muted">{copy.message}</Text>

        <Card className="mt-6 w-full">
          {referenceId ? (
            <View className="flex-row items-center justify-between border-b border-line/70 py-2">
              <Text className="text-sm text-muted">Reference</Text>
              <Text className="text-sm font-semibold text-ink">{referenceId}</Text>
            </View>
          ) : null}
          <View className="flex-row items-center justify-between py-2">
            <Text className="text-sm text-muted">Status</Text>
            {meta ? <Badge tone={meta.tone}>{meta.label}</Badge> : <Badge tone="info">Submitted</Badge>}
          </View>
          <View className="flex-row items-center justify-between border-t border-line/70 py-2">
            <Text className="text-sm text-muted">Submitted</Text>
            <Text className="text-sm font-medium text-ink">{formatDateTime(new Date())}</Text>
          </View>
        </Card>

        {id ? (
          <View className="mt-6 w-full gap-2">
            <Button label={copy.action} onPress={() => router.replace(copy.route(id) as never)} />
            <Button label="Back to Home" variant="outline" onPress={() => router.replace('/(tabs)')} />
          </View>
        ) : (
          <View className="mt-6 w-full">
            <Button label="Back to Home" onPress={() => router.replace('/(tabs)')} />
          </View>
        )}
      </View>
    </Screen>
  );
}
