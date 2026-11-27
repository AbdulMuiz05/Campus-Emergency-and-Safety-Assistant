import React, { useMemo, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { INCIDENT_CATEGORIES, type IncidentCategory } from '@campus/shared';
import { useAuth } from '../../src/context/AuthContext';
import { apiErrorMessage, incidentApi } from '../../src/lib/api';
import { Button, ChipGroup, Field, InlineError, PageHeader, Screen } from '../../src/components/ui';

const WHEN_OPTIONS = [
  { key: 'now', label: 'Just now', minutes: 0 },
  { key: 'hour', label: '1 hour ago', minutes: 60 },
  { key: 'today', label: 'Earlier today', minutes: 240 },
  { key: 'yesterday', label: 'Yesterday', minutes: 60 * 24 },
];

export default function NewIncidentScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [category, setCategory] = useState<IncidentCategory | undefined>();
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [when, setWhen] = useState('now');
  const [anonymous, setAnonymous] = useState(user?.privacy?.allowAnonymousReports ?? false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const allowAnonymous = user?.privacy?.allowAnonymousReports ?? true;

  const happenedAt = useMemo(() => {
    const option = WHEN_OPTIONS.find((item) => item.key === when) ?? WHEN_OPTIONS[0];
    return new Date(Date.now() - option.minutes * 60_000).toISOString();
  }, [when]);

  const submit = async () => {
    setError(null);
    if (!category) return setError('Choose the type of incident.');
    if (description.trim().length < 10) return setError('Describe what happened in at least 10 characters.');
    if (location.trim().length < 2) return setError('Enter where it happened.');

    setSubmitting(true);
    try {
      const response = await incidentApi.create({
        category,
        description: description.trim(),
        happenedAt,
        location: location.trim(),
        anonymous: allowAnonymous ? anonymous : false,
      });
      const report = response.data;
      router.replace({
        pathname: '/success',
        params: {
          kind: 'incident',
          id: report.id,
          referenceId: report.referenceId,
          status: report.status,
        },
      });
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const confirm = () => {
    if (!category) return setError('Choose the type of incident.');
    Alert.alert('Submit incident report?', 'Campus security will review this report. Staff may follow up with you.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Submit', onPress: () => void submit() },
    ]);
  };

  return (
    <Screen>
      <PageHeader title="Report an incident" subtitle="Your report helps campus security respond and prevent future incidents." />

      {error ? <InlineError message={error} /> : null}

      <ChipGroup
        label="Incident type"
        options={INCIDENT_CATEGORIES.map((item) => ({ value: item.value, label: item.label }))}
        value={category}
        onChange={setCategory}
        columns={2}
      />

      <Field
        label="What happened?"
        value={description}
        onChangeText={setDescription}
        placeholder="Describe the incident, people involved and any immediate risks."
        multiline
      />

      <Field label="Where did it happen?" value={location} onChangeText={setLocation} placeholder="e.g. Library, second floor" />

      <ChipGroup
        label="When did it happen?"
        options={WHEN_OPTIONS.map((item) => ({ value: item.key, label: item.label }))}
        value={when}
        onChange={setWhen}
        columns={2}
      />

      <View className="mb-4 flex-row items-center justify-between rounded-xl border border-line bg-surface px-4 py-3">
        <View className="flex-1 pr-3">
          <Text className="text-sm font-medium text-ink">Report anonymously</Text>
          <Text className="text-xs text-muted">
            {allowAnonymous
              ? 'Your name is hidden from other students. Staff still see reporter details.'
              : 'Anonymous reports are disabled in your privacy settings.'}
          </Text>
        </View>
        <Switch
          value={anonymous && allowAnonymous}
          onValueChange={setAnonymous}
          disabled={!allowAnonymous}
          trackColor={{ true: '#1F5FAE', false: '#CBD5E1' }}
          accessibilityLabel="Report anonymously"
        />
      </View>

      <Button label="Submit report" onPress={confirm} loading={submitting} />
      <View className="mt-2">
        <Button label="Cancel" variant="ghost" onPress={() => router.back()} disabled={submitting} />
      </View>
    </Screen>
  );
}
