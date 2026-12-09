import { useFonts } from 'expo-font';
import { SplashScreen } from 'expo-router';
import { useEffect } from 'react';

import { AppIntentsBridge } from '@/composition/appIntents/AppIntentsBridge';
import { AppNavigator } from '@/composition/AppNavigator';
import { AppProviders } from '@/composition/AppProviders';
import { fonts } from '@/platform/fonts/fonts';
import { logStartup } from '@/platform/perf/logStartup';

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
  return (
    <AppProviders>
      {(stage) => (
        <>
          <AppNavigator stage={stage} />
          {/* Shortcuts wait in the queue of iOS until the app is in. */}
          {stage === 'app' ? <AppIntentsBridge /> : null}
        </>
      )}
    </AppProviders>
  );
}
