import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import type { Stage } from './Arrival';
import { sheetOptions, shortSheetOptions, useTheme } from '@/ui';

const SHEETS = [
  'workout/choose',
  'workout/swap',
  'workout/technique',
  'workout/machine',
  'workout/recovery',
  'workout/line',
  'workout/add',
  'history/add-exercise',
  'cards/add',
  'plan/item',
  'plan/add',
  'plan/share/index',
  'plan/share/[token]',
  'me/name',
  'me/height',
  'me/weight',
  'me/circumferences',
  'me/goal',
];
const SHORT_SHEETS = [
  'workout/menu',
  'workout/finish',
  'workout/discard',
  'history/remove',
  'plan/remove',
  'plan/own',
  'settings/preset',
  'settings/reset',
  'settings/reminder',
  'me/add-photo',
  'me/remove-photo',
];
const PUSHED = [
  'history/[id]',
  'history/records',
  'history/balance',
  'history/month',
  'exercise/[id]',
  'library',
  'programs',
  'programs/[id]',
  'plan/archive',
  'plan/proposals',
  'supplements/[id]',
  'recipes',
  'recipes/[id]',
  'plan/for-me',
  'plan/ready',
  'plan/paste',
  'start/quick',
  'start/workout',
  'me',
  'me/body',
  'me/compare',
  'me/photo/[id]',
  'settings',
  'settings/training',
  'settings/appearance',
  'settings/motion',
  'settings/modules',
  'settings/module/[id]',
  'settings/account',
  'settings/remove-account',
  'settings/help',
  'settings/reminders',
];
/** Left only by their own buttons: a swipe would throw away what was typed. */
const FORMS = ['plan/day/[id]', 'library/own', 'supplements/edit', 'recipes/edit', 'recipes/cook'];

/** Which screens exist for whom. */
interface AppNavigatorProps {
  readonly stage: Stage | 'signedOut';
}

export function AppNavigator({ stage }: AppNavigatorProps) {
  const isInside = stage === 'app';
  const theme = useTheme();
  const { colors, scheme } = theme;
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        {/* Known before the first frame, so a signed-in person never sees the welcome screen. */}
        <Stack.Protected guard={isInside}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="workout/session" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="workout/customize" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="cards/[screen]" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="plan/sections" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="cards/pinned" options={{ presentation: 'fullScreenModal' }} />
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
        <Stack.Protected guard={stage === 'loading'}>
          <Stack.Screen name="(auth)/loading" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={stage === 'onboarding'}>
          <Stack.Screen name="onboarding/name" options={{ animation: 'fade' }} />
          <Stack.Screen name="onboarding/color" />
          <Stack.Screen name="onboarding/start" />
        </Stack.Protected>
        <Stack.Protected guard={stage === 'signedOut'}>
          <Stack.Screen name="(auth)/welcome" options={{ animation: 'fade' }} />
        </Stack.Protected>
        {/* Any screen left outside the gates becomes the first one once the tabs are gone. */}
        <Stack.Protected guard={__DEV__ && isInside}>
          <Stack.Screen name="(dev)/gallery" />
          <Stack.Screen name="(dev)/gallery-sheet" options={sheetOptions(theme)} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
