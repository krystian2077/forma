import type { ThemeChoice } from '@forma/design';
import { useCallback, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { backgroundFor, useSetting } from '@/features/settings';
import { followAccent } from '@/platform/icons/appIcon';
import { FigureContext, MotionProvider, ThemeProvider } from '@/ui';

/** Connects the look of the app with the settings: both are synchronous, so nothing flashes. */
export function Appearance({ children }: { readonly children: ReactNode }) {
  const [accent, setAccent] = useSetting('appearance.accent');
  const [mode, setMode] = useSetting('appearance.mode');
  const [darkBackground, setDarkBackground] = useSetting('appearance.background');
  const [figure] = useSetting('appearance.figure');
  const [iconFollows] = useSetting('appearance.iconFollowsAccent');
  const [animations] = useSetting('motion.animations');
  const isSystemDark = useColorScheme() !== 'light';
  const background = backgroundFor({ mode, background: darkBackground, isSystemDark });
  const choice = useMemo(() => ({ accent, background }), [accent, background]);

  const change = useCallback(
    (patch: Partial<ThemeChoice>) => {
      if (patch.accent) {
        setAccent(patch.accent);
        // Here and not in an effect: a color that arrives with a sync must not raise the alert of iOS.
        void followAccent(patch.accent, iconFollows);
      }
      if (!patch.background) return;
      setMode(patch.background === 'light' ? 'light' : 'dark');
      if (patch.background !== 'light') setDarkBackground(patch.background);
    },
    [setAccent, setMode, setDarkBackground, iconFollows],
  );

  return (
    <MotionProvider level={animations}>
      <ThemeProvider choice={choice} onChange={change}>
        <FigureContext value={figure}>{children}</FigureContext>
      </ThemeProvider>
    </MotionProvider>
  );
}
