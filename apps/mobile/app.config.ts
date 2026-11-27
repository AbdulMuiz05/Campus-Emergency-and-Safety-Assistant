import type { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Campus Safety',
  slug: 'campus-safety-assistant',
  version: '1.0.0',
  scheme: 'campussafety',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'edu.campus.safetyassistant',
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'Campus Safety uses your location to send responders to you during an emergency and to show nearby safety points.',
      NSCameraUsageDescription:
        'Campus Safety lets you attach a photo to lost and found reports.',
      NSPhotoLibraryUsageDescription:
        'Campus Safety lets you attach a photo to lost and found reports.',
    },
  },
  android: {
    package: 'edu.campus.safetyassistant',
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    permissions: [
      'ACCESS_COARSE_LOCATION',
      'ACCESS_FINE_LOCATION',
      'POST_NOTIFICATIONS',
    ],
    config: {
      googleMaps: {
        apiKey: process.env.GOOGLE_MAPS_API_KEY ?? '',
      },
    },
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        resizeMode: 'contain',
        backgroundColor: '#F7F9FC',
        imageWidth: 160,
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Campus Safety uses your location to send responders to you during an emergency.',
      },
    ],
    [
      'expo-notifications',
      {
        color: '#1F5FAE',
      },
    ],
  ],
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000/api',
    eas: {
      projectId: process.env.EAS_PROJECT_ID,
    },
  },
  experiments: {
    // tsconfig `paths` is used only to pin React 19 types in this workspace;
    // Metro must keep resolving the real React runtime package.
    tsconfigPaths: false,
  },
});
