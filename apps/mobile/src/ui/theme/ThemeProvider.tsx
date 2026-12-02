import { DEFAULT_ACCENT, createTheme, type Theme, type ThemeChoice } from '@forma/design';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { useIncreasedContrast } from './useIncreasedContrast';

interface ThemeControls {
  readonly choice: ThemeChoice;
  readonly change: (patch: Partial<ThemeChoice>) => void;
}

const DEFAULT_CHOICE: ThemeChoice = { accent: DEFAULT_ACCENT, background: 'black' };

const ThemeContext = createContext<Theme>(createTheme(DEFAULT_CHOICE));
const ThemeControlsContext = createContext<ThemeControls | null>(null);

interface ThemeProviderProps {
  readonly choice: ThemeChoice;
  readonly onChange: (patch: Partial<ThemeChoice>) => void;
  readonly children: ReactNode;
}

function resolveTheme(choice: ThemeChoice, isContrastIncreased: boolean): Theme {
  const theme = createTheme(choice, isContrastIncreased);
  if (!isContrastIncreased) return theme;
  const cardBorder = theme.colors.cardBorderHighContrast;
  return { ...theme, colors: { ...theme.colors, cardBorder } };
}

/** Holds no state of its own: the choice lives in the settings, known before the first frame. */
export function ThemeProvider({ choice, onChange, children }: ThemeProviderProps) {
  const isContrastIncreased = useIncreasedContrast();
  const theme = useMemo(
    () => resolveTheme(choice, isContrastIncreased),
    [choice, isContrastIncreased],
  );
  const controls = useMemo(() => ({ choice, change: onChange }), [choice, onChange]);
  return (
    <ThemeControlsContext value={controls}>
      <ThemeContext value={theme}>{children}</ThemeContext>
    </ThemeControlsContext>
  );
}

export const useTheme = (): Theme => useContext(ThemeContext);

export function useThemeControls(): ThemeControls {
  const controls = useContext(ThemeControlsContext);
  if (!controls) throw new Error('useThemeControls needs a ThemeProvider above');
  return controls;
}
