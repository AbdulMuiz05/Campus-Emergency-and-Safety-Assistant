export interface UserLocation {
  lat: number;
  lng: number;
  accuracy: number;
}

export function getCurrentLocation(timeout = 12_000): Promise<UserLocation> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location is not supported on this device. Select a campus location instead.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        }),
      (error) => reject(new Error(describeLocationError(error))),
      { enableHighAccuracy: true, timeout, maximumAge: 60_000 },
    );
  });
}

export function describeLocationError(error: GeolocationPositionError | Error): string {
  if (error instanceof Error) return error.message;
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'Location permission was denied. Enable location access in your browser settings, or select a campus location manually.';
    case error.POSITION_UNAVAILABLE:
      return 'Your location is currently unavailable. Try again or select a campus location.';
    case error.TIMEOUT:
      return 'Getting your location took too long. Try again or select a campus location.';
    default:
      return 'Could not get your location. Select a campus location instead.';
  }
}
