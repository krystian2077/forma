import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Forma',
  slug: 'forma',
  version: '0.1.0',
  scheme: 'forma',
  platforms: ['ios'],
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  backgroundColor: '#000000',
  ios: {
    bundleIdentifier: 'pl.krystianpotaczek.forma',
    supportsTablet: false,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      CFBundleDevelopmentRegion: 'pl',
      // Reanimated runs at 120 Hz on ProMotion displays only with this flag.
      CADisableMinimumFrameDurationOnPhone: true,
    },
  },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-localization',
    [
      'expo-splash-screen',
      { backgroundColor: '#000000', image: './assets/splash.png', imageWidth: 84 },
    ],
  ],
  experiments: { typedRoutes: true },
};

export default config;
