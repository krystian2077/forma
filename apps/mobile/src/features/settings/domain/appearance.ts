import type { SettingValue } from './registry';

type Mode = SettingValue<'appearance.mode'>;
type DarkBackground = SettingValue<'appearance.background'>;
export type Background = DarkBackground | 'light';

interface Appearance {
  readonly mode: Mode;
  readonly background: DarkBackground;
  readonly isSystemDark: boolean;
}

export function backgroundFor({ mode, background, isSystemDark }: Appearance): Background {
  const isLight = mode === 'light' || (mode === 'system' && !isSystemDark);
  return isLight ? 'light' : background;
}
