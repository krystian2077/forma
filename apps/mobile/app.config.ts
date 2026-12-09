import type { ExpoConfig } from 'expo/config';

const MICROPHONE = 'Forma słucha serii, którą mówisz, np. „sześćdziesiąt na dziesięć”.';

const config: ExpoConfig = {
  name: 'Forma',
  slug: 'forma',
  version: '0.1.0',
  scheme: 'forma',
  // The browser is only for the preview of developers (ADR 0044).
  platforms: process.env['FORMA_PREVIEW'] === '1' ? ['ios', 'web'] : ['ios'],
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  backgroundColor: '#000000',
  ios: {
    bundleIdentifier: 'pl.krystianpotaczek.forma',
    supportsTablet: false,
    usesAppleSignIn: true,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      CFBundleDevelopmentRegion: 'pl',
      // Lets the system translate the Sign in with Apple button.
      CFBundleAllowMixedLocalizations: true,
      // Reanimated runs at 120 Hz on ProMotion displays only with this flag.
      CADisableMinimumFrameDurationOnPhone: true,
    },
  },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-localization',
    'expo-sqlite',
    'expo-secure-store',
    'expo-apple-authentication',
    [
      // Widget and Live Activity, written in React (ADR 0048).
      'expo-widgets',
      {
        widgets: [
          {
            name: 'Today',
            displayName: 'Forma: dziś',
            description: 'Następny trening i ten tydzień',
            ios: { supportedFamilies: ['systemSmall', 'systemMedium'] },
          },
        ],
      },
    ],
    [
      // Body photos (ADR 0053): the system picker needs no permission, the camera asks once.
      'expo-image-picker',
      {
        cameraPermission: 'Forma robi zdjęcie sylwetki, które zostaje tylko na tym iPhonie.',
        photosPermission:
          'Forma bierze wybrane zdjęcie sylwetki, które zostaje tylko na tym iPhonie.',
        // One microphone text for the whole app: false here would remove the one of the voice.
        microphonePermission: MICROPHONE,
      },
    ],
    [
      'expo-speech-recognition',
      {
        microphonePermission: MICROPHONE,
        speechRecognitionPermission:
          'Forma rozpoznaje mowę po polsku na tym iPhonie. Nagranie nie trafia do internetu.',
      },
    ],
    'expo-app-intents',
    // The module healthWeight; nothing read from Health leaves the phone (ADR 0056).
    [
      '@kingstinct/react-native-healthkit',
      {
        NSHealthShareUsageDescription:
          'Forma odczytuje wagę z Apple Zdrowie, żeby uzupełnić wykres wagi. Dane zostają na tym iPhonie.',
        NSHealthUpdateUsageDescription:
          'Forma zapisuje zakończone treningi w Apple Zdrowie jako trening siłowy.',
        background: false,
      },
    ],
    // One icon per accent besides blue, for "Ikona w kolorze aplikacji" (scripts/build_icons.py).
    [
      'expo-alternate-app-icons',
      ['pink', 'purple', 'indigo', 'mint', 'green', 'orange', 'red'].map(
        (accent) => `./assets/icons/${accent}.png`,
      ),
    ],
    [
      'expo-splash-screen',
      { backgroundColor: '#000000', image: './assets/splash.png', imageWidth: 84 },
    ],
  ],
  experiments: {
    typedRoutes: true,
    // The Swift of the shortcuts must be compiled into the app target (ADR 0055).
    inlineModules: { watchedDirectories: ['app-intents', 'native'] },
  },
};

export default config;
