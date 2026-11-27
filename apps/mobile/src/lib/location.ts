import * as Location from 'expo-location';
import { DEFAULT_CAMPUS, type GeoPoint } from '@campus/shared';

export type LocationResult = {
  point: GeoPoint;
  precise: boolean;
  reason?: string;
};

export async function getCurrentLocation(): Promise<LocationResult> {
  try {
    const services = await Location.hasServicesEnabledAsync();
    if (!services) {
      return {
        point: { ...DEFAULT_CAMPUS, label: 'Main Campus (approximate)' },
        precise: false,
        reason: 'Location services are turned off. Using the campus centre.',
      };
    }
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== 'granted') {
      return {
        point: { ...DEFAULT_CAMPUS, label: 'Main Campus (approximate)' },
        precise: false,
        reason: 'Location permission was denied. Using the campus centre — you can describe where you are instead.',
      };
    }
    const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    return {
      point: {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        label: 'Current location',
      },
      precise: true,
    };
  } catch {
    return {
      point: { ...DEFAULT_CAMPUS, label: 'Main Campus (approximate)' },
      precise: false,
      reason: 'Could not get a precise location. Using the campus centre.',
    };
  }
}
