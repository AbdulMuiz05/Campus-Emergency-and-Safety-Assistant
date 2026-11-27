import React, { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { EMERGENCY_TYPES, SEVERITIES, type EmergencyType, type GeoPoint, type Severity } from '@campus/shared';
import { useAuth } from '../../src/context/AuthContext';
import { apiErrorMessage, emergencyApi } from '../../src/lib/api';
import { getCurrentLocation } from '../../src/lib/location';
import {
  Button,
  Card,
  ChipGroup,
  Field,
  InlineError,
  PageHeader,
  Screen,
} from '../../src/components/ui';

export default function NewEmergencyScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [type, setType] = useState<EmergencyType | undefined>();
  const [severity, setSeverity] = useState<Severity>('high');
  const [description, setDescription] = useState('');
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
    if (!type) return setError('Choose the type of emergency.');
    if (!location) return setError('Your location is still being determined. Tap "Update my location" and try again.');

    setSubmitting(true);
    try {
      const response = await emergencyApi.create({
        type,
        severity,
        description: description.trim() || undefined,
        location,
      });
      const request = response.data;
      router.replace({
        pathname: '/success',
        params: {
          kind: 'emergency',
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
    if (!type) return setError('Choose the type of emergency.');
    Alert.alert(
      'Send emergency SOS?',
      'Campus security will be alerted immediately with your location. Only send a real emergency.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Send SOS', style: 'destructive', onPress: () => void send() },
      ],
    );
  };

  return (
    <Screen>
      <PageHeader title="Emergency SOS" subtitle="Security is alerted with your location as soon as you confirm." />

      <View className="mb-4 flex-row items-center gap-2 rounded-xl border border-danger-100 bg-danger-50 p-3">
        <Ionicons name="warning-outline" size={18} color="#B42318" />
        <Text className="flex-1 text-xs leading-4 text-danger-700">
          False alerts delay help for others. Call campus security directly for anything life-threatening if you can.
        </Text>
      </View>

      {error ? <InlineError message={error} /> : null}

      <ChipGroup
        label="What is the emergency?"
        options={EMERGENCY_TYPES.map((item) => ({ value: item.value, label: item.label, description: item.description }))}
        value={type}
        onChange={setType}
      />

      <ChipGroup
        label="Severity"
        options={SEVERITIES.map((item) => ({ value: item.value, label: item.label }))}
        value={severity}
        onChange={setSeverity}
        columns={2}
      />

      <Field
        label="Details"
        optional
        value={description}
        onChangeText={setDescription}
        placeholder="Describe what is happening, how many people are involved and any hazards."
        multiline
      />

      <Card className="mb-4">
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-brand-50">
            <Ionicons name="location-outline" size={20} color="#1F5FAE" />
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

      <Button label="Send SOS" variant="danger" onPress={confirm} loading={submitting} />
      <View className="mt-2">
        <Button label="Cancel" variant="ghost" onPress={() => router.back()} disabled={submitting} />
      </View>

      {user?.phone ? (
        <Text className="mt-4 text-center text-xs text-muted">
          Responders may call your registered number {user.phone}.
        </Text>
      ) : null}
    </Screen>
  );
}
