import { radius } from '@forma/design';
import { View, type ColorValue } from 'react-native';

import { AccentSurface } from './AccentSurface';
import { Symbol, type SymbolName } from './Symbol';
import { makeStyles } from './theme/makeStyles';

const SHAPES = {
  26: { radius: radius.icon26, icon: 14 },
  30: { radius: radius.icon30, icon: 17 },
  36: { radius: radius.icon36, icon: 19 },
  42: { radius: radius.icon42, icon: 22 },
  56: { radius: radius.icon56, icon: 28 },
  64: { radius: radius.icon64, icon: 30 },
} as const;

interface IconSquareProps {
  readonly symbol: SymbolName;
  readonly size?: keyof typeof SHAPES;
  readonly tone?: 'accent' | 'tint' | 'neutral';
  /** A fixed tile color (docs/03 §2.5); wins over the tone. */
  readonly color?: ColorValue | null | undefined;
}

export function IconSquare({ symbol, size = 30, tone = 'accent', color }: IconSquareProps) {
  const styles = useStyles();
  const shape = SHAPES[size];
  const box = { width: size, height: size };
  if (color) {
    const tile = { ...box, borderRadius: shape.radius, backgroundColor: color };
    return (
      <View style={[styles.tile, tile]}>
        <Symbol name={symbol} size={shape.icon} color="white" />
      </View>
    );
  }
  if (tone === 'accent') {
    return (
      <AccentSurface cornerRadius={shape.radius} sheen="none" style={[styles.tile, box]}>
        <Symbol name={symbol} size={shape.icon} color="onAccent" />
      </AccentSurface>
    );
  }
  const background = tone === 'tint' ? styles.tint : styles.neutral;
  return (
    <View style={[styles.tile, background, { ...box, borderRadius: shape.radius }]}>
      <Symbol
        name={symbol}
        size={shape.icon}
        color={tone === 'tint' ? 'accent' : 'textSecondary'}
      />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  tile: { alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' },
  tint: { backgroundColor: colors.accentTint },
  neutral: { backgroundColor: colors.fill1 },
}));
