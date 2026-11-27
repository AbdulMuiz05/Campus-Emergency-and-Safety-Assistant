import React, { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MEDICAL_KINDS, type GeoPoint, type MedicalKind } from '@campus/shared';
import { apiErrorMessage, medicalApi } from '../../src/lib/api';
import { getCurrentLocation } from '../../src/lib/location';
import { Button, Card, ChipGroup, Field, InlineError, PageHeader, Screen } from '../../src/components/ui';

export default function NewMedicalScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ kind?: string }>();
  const initialKind = MEDICAL_KINDS.some((item) => item.value === params.kind)
    ? (params.kind as MedicalKind)
    : undefined;
  const [kind, setKind] = useState<MedicalKind | undefined>(initialKind);
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [destination, setDestination] = useState('');
  const [location, setLocation] = useState<GeoPoint | null>(null);
  const [locationNote, setLocationNote] = useState<string | null>(null);
  const [locating, setLocating] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const refreshLocation = async () => {
    setLocating(true);
    const result = await getCurrentLocation();
    setLocation(result.point);
    setLocationNote(result.precise ? null : result.reason ?? null);
    setLocating(false);
  };

  useEffect(() => {
    void refreshLocation();
  }, []);

  const send = async () => {
    setError(null);
    if (!kind) return setError('Choose the medical support you need.');
    if (!location) return setError('Your location is still being determined. Try again in a moment.');

    setSubmitting(true);
    try {
      const response = await medicalApi.create({
        kind,
        description: description.trim() || undefined,
        notes: notes.trim() || undefined,
        destination: kind === 'ambulance' ? destination.trim() || undefined : undefined,
        location,
      });
      const request = response.data;
      router.replace({
        pathname: '/success',
        params: {
          kind: 'medical',
          id: request.id,
          referenceId: request.referenceId,
          status: request.status,
        },
      });
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const confirm = () => {
    if (!kind) return setError('Choose the medical support you need.');
    if (kind === 'sos') {
      Alert.alert(
        'Send medical SOS?',
        'Campus medical staff will be alerted immediately with your location.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Send SOS', style: 'destructive', onPress: () => void send() },
        ],
      );
      return;
    }
    void send();
  };

  return (
    <Screen>
      <PageHeader title="Medical help" subtitle="Campus medical staff respond to your location." />

      {error ? <InlineError message={error} /> : null}

      <ChipGroup
        label="What do you need?"
        options={MEDICAL_KINDS.map((item) => ({ value: item.value, label: item.label, description: item.description }))}
        value={kind}
        onChange={setKind}
      />

      <Field
        label="Describe the situation"
        optional
        value={description}
        onChangeText={setDescription}
        placeholder="Symptoms, how long they have lasted and anything urgent."
        multiline
      />
      <Field
        label="Medical notes"
        optional
        value={notes}
        onChangeText={setNotes}
        placeholder="Allergies, medication, existing conditions or anything responders should know."
        multiline
      />
      {kind === 'ambulance' ? (
        <Field
          label="Destination"
          optional
          value={destination}
          onChangeText={setDestination}
          placeholder="e.g. Campus Medical Centre or City Hospital"
        />
      ) : null}

      <Card className="mb-4">
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-teal-50">
            <View>
              <Text className="text-center text-base font-bold text-teal-700">+</Text>
            </View>
          </View>
          <View className="flex-1">
            <Text className="text-sm font-semibold text-ink">
              {locating ? 'Getting your location…' : location?.label ?? 'Location unavailable'}
            </Text>
            <Text className="mt-0.5 text-xs text-muted">
              {location ? `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}` : 'Waiting for GPS'}
            </Text>
          </View>
          <Button label="Update" size="sm" variant="outline" onPress={() => void refreshLocation()} loading={locating} />
        </View>
        {locationNote ? <Text className="mt-2 text-xs text-warning-700">{locationNote}</Text> : null}
      </Card>

      <Button
        label={kind === 'sos' ? 'Send medical SOS' : kind === 'ambulance' ? 'Request ambulance' : 'Request medical staff'}
        variant="secondary"
        onPress={confirm}
        loading={submitting}
      />
      <View className="mt-2">
        <Button label="Cancel" variant="ghost" onPress={() => router.back()} disabled={submitting} />
      </View>
    </Screen>
  );
}
