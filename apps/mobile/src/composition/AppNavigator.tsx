import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { sheetOptions, shortSheetOptions, useTheme } from '@/ui';

const SHEETS = [
  'workout/choose',
  'workout/swap',
  'workout/technique',
  'workout/machine',
  'history/add-exercise',
  'plan/item',
  'plan/add',
  'me/name',
  'me/height',
  'me/weight',
  'me/goal',
];
const SHORT_SHEETS = [
  'workout/menu',
  'workout/finish',
  'workout/discard',
  'history/remove',
  'plan/remove',
  'settings/preset',
  'settings/reset',
];
const PUSHED = [
  'history/[id]',
  'history/records',
  'exercise/[id]',
  'library',
  'programs',
  'programs/[id]',
  'plan/archive',
  'me',
  'settings',
  'settings/training',
  'settings/appearance',
  'settings/motion',
  'settings/modules',
  'settings/module/[id]',
  'settings/account',
  'settings/remove-account',
  'settings/help',
];
/** Left only by their own buttons: a swipe would throw away what was typed. */
const FORMS = ['plan/day/[id]', 'library/own'];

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
          <Stack.Screen name="workout/customize" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="history/edit" options={{ presentation: 'fullScreenModal' }} />
          {PUSHED.map((name) => (
            <Stack.Screen key={name} name={name} />
          ))}
          {FORMS.map((name) => (
            <Stack.Screen key={name} name={name} options={{ gestureEnabled: false }} />
          ))}
          {SHEETS.map((name) => (
            <Stack.Screen key={name} name={name} options={sheetOptions(theme)} />
          ))}
          {SHORT_SHEETS.map((name) => (
            <Stack.Screen key={name} name={name} options={shortSheetOptions(theme)} />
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
