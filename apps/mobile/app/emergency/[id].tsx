import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { RequestDetailScreen } from '../../src/components/RequestDetailScreen';

export default function EmergencyDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RequestDetailScreen kind="emergency" id={String(id)} />;
}
