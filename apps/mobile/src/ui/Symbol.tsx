import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { useTheme } from './theme/ThemeProvider';
import type { TextColor } from './Text';

export type SymbolName = Extract<SymbolViewProps['name'], string>;

interface SymbolProps {
  readonly name: SymbolName;
  readonly size: number;
  readonly color?: TextColor;
  readonly weight?: 'regular' | 'medium' | 'semibold' | 'bold';
}

/** Decorative by design: the control that contains it carries the label. */
export function Symbol({ name, size, color = 'text', weight = 'semibold' }: SymbolProps) {
  const { colors } = useTheme();
  return (
    <SymbolView
      name={name}
      size={size}
      weight={weight}
      tintColor={colors[color]}
      accessibilityElementsHidden
    />
  );
}
