import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { RequestDetailScreen } from '../../src/components/RequestDetailScreen';

export default function MedicalDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RequestDetailScreen kind="medical" id={String(id)} />;
}
