import React, { useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LF_CATEGORIES, LF_CATEGORY_LABELS } from '@campus/shared';
import { apiErrorMessage, lostFoundApi } from '../../src/lib/api';
import { Button, ChipGroup, Field, InlineError, PageHeader, Screen } from '../../src/components/ui';

const WHEN_OPTIONS = [
  { key: 'now', label: 'Today', minutes: 0 },
  { key: 'yesterday', label: 'Yesterday', minutes: 60 * 24 },
  { key: 'days', label: 'A few days ago', minutes: 60 * 48 },
  { key: 'week', label: 'Last week', minutes: 60 * 24 * 6 },
];

export default function NewLostFoundScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string }>();
  const type = params.type === 'found' ? 'found' : 'lost';
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>('electronics');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('');
  const [brand, setBrand] = useState('');
  const [location, setLocation] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [when, setWhen] = useState('now');
  const [contactPreference, setContactPreference] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const occurredAt = useMemo(() => {
    const option = WHEN_OPTIONS.find((item) => item.key === when) ?? WHEN_OPTIONS[0];
    return new Date(Date.now() - option.minutes * 60_000).toISOString();
  }, [when]);

  const submit = async () => {
    setError(null);
    if (name.trim().length < 2) return setError('Enter the item name.');
    if (description.trim().length < 5) return setError('Add a short description of the item.');
    if (location.trim().length < 2) return setError(type === 'lost' ? 'Where did you last see it?' : 'Where did you find it?');

    setSubmitting(true);
    try {
      const response = await lostFoundApi.create({
        type,
        name: name.trim(),
        category,
        description: description.trim(),
        color: color.trim() || undefined,
        brand: brand.trim() || undefined,
        location: location.trim(),
        currentLocation: currentLocation.trim() || undefined,
        occurredAt,
        contactPreference: contactPreference.trim() || undefined,
      });
      const item = response.data;
      router.replace({
        pathname: '/success',
        params: {
          kind: type,
          id: item.id,
          referenceId: item.referenceId,
          status: item.status,
        },
      });
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <PageHeader
        title={type === 'lost' ? 'Report lost item' : 'Report found item'}
        subtitle={
          type === 'lost'
            ? 'Describe the item so it can be matched with found reports.'
            : 'Describe the item you found so staff can return it safely.'
        }
      />

      {error ? <InlineError message={error} /> : null}

      <Field label="Item name" value={name} onChangeText={setName} placeholder="e.g. Black wallet, blue backpack" />
      <ChipGroup
        label="Category"
        options={LF_CATEGORIES.map((value) => ({ value, label: LF_CATEGORY_LABELS[value] ?? value }))}
        value={category}
        onChange={setCategory}
        columns={2}
      />
      <Field
        label="Description"
        value={description}
        onChangeText={setDescription}
        placeholder="Distinguishing marks, contents, or anything that helps identify it."
        multiline
      />
      <Field label="Colour" optional value={color} onChangeText={setColor} placeholder="e.g. Black" />
      <Field label="Brand" optional value={brand} onChangeText={setBrand} placeholder="e.g. Nike, Lenovo" />
      <Field
        label={type === 'lost' ? 'Last seen location' : 'Found location'}
        value={location}
        onChangeText={setLocation}
        placeholder="e.g. Library - Reading Room"
      />
      <Field
        label="Current item location"
        optional
        value={currentLocation}
        onChangeText={setCurrentLocation}
        placeholder={type === 'lost' ? 'Leave blank if unknown' : 'e.g. Security Office main desk'}
      />
      <ChipGroup
        label={type === 'lost' ? 'When did you lose it?' : 'When did you find it?'}
        options={WHEN_OPTIONS.map((item) => ({ value: item.key, label: item.label }))}
        value={when}
        onChange={setWhen}
        columns={2}
      />
      <Field
        label="Contact preference"
        optional
        value={contactPreference}
        onChangeText={setContactPreference}
        placeholder="e.g. Email me or call after 5 pm"
      />

      <Button label={type === 'lost' ? 'Submit lost item report' : 'Submit found item report'} onPress={submit} loading={submitting} />
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} disabled={submitting} />
    </Screen>
  );
}
