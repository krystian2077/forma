import { useFonts } from 'expo-font';
import { Stack, SplashScreen } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AppProviders } from '@/composition/AppProviders';
import { fonts } from '@/platform/fonts/fonts';
import { logStartup } from '@/platform/perf/logStartup';
import { sheetOptions, useTheme } from '@/ui';

void SplashScreen.preventAutoHideAsync();

export { ScreenErrorBoundary as ErrorBoundary } from '@/composition/ScreenErrorBoundary';

export default function RootLayout() {
  const [areFontsLoaded, fontError] = useFonts(fonts);
  const isReady = areFontsLoaded || fontError !== null;

  useEffect(() => {
    if (!isReady) return;
    SplashScreen.hide();
    logStartup();
  }, [isReady]);

  // With a font error the app still starts, in the system font.
  if (!isReady) return null;
  return <AppProviders>{(isSignedIn) => <Navigator isSignedIn={isSignedIn} />}</AppProviders>;
}

function Navigator({ isSignedIn }: { readonly isSignedIn: boolean }) {
  const theme = useTheme();
  const { colors, scheme } = theme;
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        {/* Known before the first frame, so a signed-in person never sees the welcome screen. */}
        <Stack.Protected guard={isSignedIn}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={!isSignedIn}>
          <Stack.Screen name="(auth)/welcome" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="(dev)/gallery" />
          <Stack.Screen name="(dev)/gallery-sheet" options={sheetOptions(theme)} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
