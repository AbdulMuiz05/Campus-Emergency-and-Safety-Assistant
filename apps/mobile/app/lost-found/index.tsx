import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { LostFoundItem } from '@campus/shared';
import { apiErrorMessage, lostFoundApi } from '../../src/lib/api';
import { relativeTime } from '../../src/lib/format';
import { Badge, Button, EmptyState, ErrorState, Loading, PageHeader, Screen } from '../../src/components/ui';

type TypeFilter = 'all' | 'lost' | 'found';

export default function LostFoundScreen() {
  const router = useRouter();
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<TypeFilter>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const response = await lostFoundApi.list({
          search: search.trim() || undefined,
          type: filter === 'all' ? undefined : filter,
          limit: 50,
        });
        setItems(response.items);
      } catch (err) {
        setError(apiErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, filter],
  );

  useEffect(() => {
    const timer = setTimeout(() => void load(), search ? 400 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  useFocusEffect(
    useCallback(() => {
      void load(true);
    }, [load]),
  );

  return (
    <Screen scroll={false}>
      <PageHeader title="Lost & Found" subtitle="Search reported items or report something you lost or found." />

      <View className="mb-3 flex-row gap-2">
        <Button label="Report lost" size="sm" className="flex-1" onPress={() => router.push('/lost-found/new?type=lost')} />
        <Button
          label="Report found"
          size="sm"
          variant="secondary"
          className="flex-1"
          onPress={() => router.push('/lost-found/new?type=found')}
        />
      </View>

      <View className="mb-3 flex-row items-center gap-2 rounded-xl border border-line bg-surface px-3">
        <Ionicons name="search" size={18} color="#526170" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search by item, brand or location…"
          placeholderTextColor="#8694A5"
          className="flex-1 py-3 text-sm text-ink"
          returnKeyType="search"
          accessibilityLabel="Search lost and found items"
        />
        {search ? (
          <Pressable onPress={() => setSearch('')} accessibilityLabel="Clear search" hitSlop={8}>
            <Ionicons name="close-circle" size={18} color="#8694A5" />
          </Pressable>
        ) : null}
      </View>

      <View className="mb-4 flex-row gap-2">
        {(['all', 'lost', 'found'] as TypeFilter[]).map((option) => {
          const active = option === filter;
          return (
            <Pressable
              key={option}
              onPress={() => setFilter(option)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              className={`rounded-full border px-4 py-1.5 ${
                active ? 'border-brand-600 bg-brand-600' : 'border-line bg-surface'
              }`}
            >
              <Text className={`text-xs font-semibold capitalize ${active ? 'text-white' : 'text-muted'}`}>{option}</Text>
            </Pressable>
          );
        })}
      </View>

      {loading && items.length === 0 ? <Loading /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

      {!loading && !error ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void load(true);
              }}
            />
          }
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          {items.length === 0 ? (
            <EmptyState title="No items found" description="Try a different search or report the item so others can help." />
          ) : (
            items.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => router.push(`/lost-found/${item.id}`)}
                className="mb-2 rounded-2xl border border-line bg-surface p-4 active:opacity-80"
              >
                <View className="flex-row items-start justify-between gap-2">
                  <Text className="flex-1 text-sm font-semibold text-ink">{item.name}</Text>
                  <Badge tone={item.type === 'lost' ? 'warning' : 'success'}>
                    {item.type === 'lost' ? 'Lost' : 'Found'}
                  </Badge>
                </View>
                <Text className="mt-1 text-xs text-muted">
                  {item.category} · {item.location} · {relativeTime(item.createdAt)}
                </Text>
                <View className="mt-2 flex-row items-center justify-between">
                  <Text className="text-xs text-muted">{item.referenceId}</Text>
                  <Text className="text-xs font-medium text-ink">
                    {item.status === 'available' ? 'Available' : item.status.replace(/_/g, ' ')}
                  </Text>
                </View>
              </Pressable>
            ))
          )}
        </ScrollView>
      ) : null}
    </Screen>
  );
}
