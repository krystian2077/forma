import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { sheetOptions, useTheme } from '@/ui';

const SHEETS = [
  'workout/choose',
  'workout/menu',
  'workout/swap',
  'workout/technique',
  'workout/machine',
  'workout/finish',
];

/** Which screens exist for whom. */
export function AppNavigator({ isSignedIn }: { readonly isSignedIn: boolean }) {
  const theme = useTheme();
  const { colors, scheme } = theme;
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        {/* Known before the first frame, so a signed-in person never sees the welcome screen. */}
        <Stack.Protected guard={isSignedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="workout/session" options={{ presentation: 'fullScreenModal' }} />
          {SHEETS.map((name) => (
            <Stack.Screen key={name} name={name} options={sheetOptions(theme)} />
          ))}
        </Stack.Protected>
        <Stack.Protected guard={!isSignedIn}>
          <Stack.Screen name="(auth)/welcome" options={{ animation: 'fade' }} />
        </Stack.Protected>
        {/* Any screen left outside the gates becomes the first one once the tabs are gone. */}
        <Stack.Protected guard={__DEV__ && isSignedIn}>
          <Stack.Screen name="(dev)/gallery" />
          <Stack.Screen name="(dev)/gallery-sheet" options={sheetOptions(theme)} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
