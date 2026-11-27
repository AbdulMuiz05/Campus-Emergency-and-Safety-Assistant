import React from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';

export default function Index() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-canvas">
        <ActivityIndicator size="large" color="#1F5FAE" />
        <Text className="text-sm text-muted">Loading Campus Safety…</Text>
      </View>
    );
  }

  return <Redirect href={user ? '/(tabs)' : '/login'} />;
}
