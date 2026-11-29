import { accentColors, type AccentColors, type AccentName } from './accents';
import type { Hex } from './color';
import { palettes, recordColor, semanticColors } from './palettes';
import type { BackgroundName, Palette } from './palettes';

export type ColorScheme = 'dark' | 'light';

export interface ThemeColors extends Palette, AccentColors {
  readonly success: Hex;
  readonly warning: Hex;
  readonly danger: Hex;
  readonly heart: Hex;
  readonly white: Hex;
  readonly record: Hex;
}

export interface ThemeChoice {
  readonly accent: AccentName;
  readonly background: BackgroundName;
}

export interface Theme extends ThemeChoice {
  readonly scheme: ColorScheme;
  readonly colors: ThemeColors;
}

export function createTheme({ accent, background }: ThemeChoice): Theme {
  const scheme = background === 'light' ? 'light' : 'dark';
  return {
    accent,
    background,
    scheme,
    colors: {
      ...palettes[background],
      ...accentColors(accent, scheme),
      ...semanticColors,
      record: recordColor(accent),
    },
  };
}
