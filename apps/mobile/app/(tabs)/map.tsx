import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { DEFAULT_CAMPUS, LOCATION_CATEGORY_LABELS, type CampusLocation } from '@campus/shared';
import { locationApi, apiErrorMessage } from '../../src/lib/api';
import { getCurrentLocation } from '../../src/lib/location';
import { Badge, Button, ErrorState, InfoRow, Loading, Screen } from '../../src/components/ui';

const CATEGORY_TINT: Record<string, string> = {
  security_office: '#1F5FAE',
  medical: '#B42318',
  safe_zone: '#167A43',
  emergency_exit: '#8A5A00',
  emergency_point: '#087F8C',
  building: '#526170',
};

export default function MapScreen() {
  const mapRef = useRef<MapView>(null);
  const [locations, setLocations] = useState<CampusLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CampusLocation | null>(null);
  const [myPoint, setMyPoint] = useState<{ lat: number; lng: number } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await locationApi.list();
      setLocations(response.data);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const region = useMemo(
    () => ({
      latitude: DEFAULT_CAMPUS.lat,
      longitude: DEFAULT_CAMPUS.lng,
      latitudeDelta: 0.012,
      longitudeDelta: 0.012,
    }),
    [],
  );

  const locateMe = async () => {
    const result = await getCurrentLocation();
    setMyPoint({ lat: result.point.lat, lng: result.point.lng });
    mapRef.current?.animateToRegion(
      {
        latitude: result.point.lat,
        longitude: result.point.lng,
        latitudeDelta: 0.008,
        longitudeDelta: 0.008,
      },
      500,
    );
    if (!result.precise && result.reason) {
      setError(result.reason);
    }
  };

  return (
    <Screen scroll={false}>
      <View className="mb-3 mt-3 flex-row items-center justify-between">
        <View>
          <Text className="text-2xl font-bold text-ink">Campus map</Text>
          <Text className="text-sm text-muted">Safety offices, medical points and safe zones</Text>
        </View>
        <Pressable
          onPress={locateMe}
          accessibilityRole="button"
          accessibilityLabel="Show my location"
          className="h-10 w-10 items-center justify-center rounded-full border border-line bg-surface"
        >
          <Ionicons name="locate-outline" size={20} color="#1F5FAE" />
        </Pressable>
      </View>

      {error ? <Text className="mb-2 text-xs text-danger-600">{error}</Text> : null}
      {loading ? <Loading /> : null}

      <View className="mb-3 overflow-hidden rounded-2xl border border-line" style={{ height: 300 }}>
        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          initialRegion={region}
          showsUserLocation
          showsMyLocationButton={false}
        >
          {myPoint ? (
            <Marker coordinate={{ latitude: myPoint.lat, longitude: myPoint.lng }} title="You are here" pinColor="#1F5FAE" />
          ) : null}
          {locations.map((location) => (
            <Marker
              key={location.id}
              coordinate={{ latitude: location.lat, longitude: location.lng }}
              title={location.name}
              description={LOCATION_CATEGORY_LABELS[location.category] ?? location.category}
              pinColor={CATEGORY_TINT[location.category] ?? '#1F5FAE'}
              onPress={() => setSelected(location)}
            />
          ))}
        </MapView>
      </View>

      {selected ? (
        <View className="mb-3 rounded-2xl border border-line bg-surface p-4">
          <View className="mb-1 flex-row items-center justify-between gap-2">
            <Text className="flex-1 text-base font-semibold text-ink">{selected.name}</Text>
            <Badge tone="info">{LOCATION_CATEGORY_LABELS[selected.category] ?? selected.category}</Badge>
          </View>
          {selected.description ? <Text className="mb-2 text-sm text-muted">{selected.description}</Text> : null}
          <InfoRow label="Coordinates" value={`${selected.lat.toFixed(5)}, ${selected.lng.toFixed(5)}`} />
          {selected.phone ? <InfoRow label="Phone" value={selected.phone} /> : null}
        </View>
      ) : null}

      <Text className="mb-2 text-base font-semibold text-ink">Safety points ({locations.length})</Text>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        {locations.map((location) => (
          <Pressable
            key={location.id}
            onPress={() => {
              setSelected(location);
              mapRef.current?.animateToRegion(
                {
                  latitude: location.lat,
                  longitude: location.lng,
                  latitudeDelta: 0.005,
                  longitudeDelta: 0.005,
                },
                400,
              );
            }}
            className="mb-2 flex-row items-center gap-3 rounded-xl border border-line bg-surface px-3 py-3 active:opacity-80"
          >
            <View
              className="h-9 w-9 items-center justify-center rounded-lg"
              style={{ backgroundColor: `${CATEGORY_TINT[location.category] ?? '#1F5FAE'}1A` }}
            >
              <Ionicons name="location" size={18} color={CATEGORY_TINT[location.category] ?? '#1F5FAE'} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-medium text-ink">{location.name}</Text>
              <Text className="text-xs text-muted">{LOCATION_CATEGORY_LABELS[location.category] ?? location.category}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#8694A5" />
          </Pressable>
        ))}
        {!loading && locations.length === 0 && !error ? (
          <ErrorState message="No campus locations are available right now." onRetry={load} />
        ) : null}
        {error && locations.length === 0 ? <Button label="Retry" variant="outline" onPress={load} /> : null}
      </ScrollView>
    </Screen>
  );
}
