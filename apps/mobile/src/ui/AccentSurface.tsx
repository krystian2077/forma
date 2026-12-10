import { effects } from '@forma/design';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useAnimatedColor } from './motion/useAnimatedColor';
import { dropShadow, sheenGradient, topHighlight } from './theme/css';
import { useTheme } from './theme/ThemeProvider';

interface Shadow {
  readonly y: number;
  readonly blur: number;
  readonly spread: number;
  /** The accent unless given. */
  readonly color?: string;
}

interface AccentSurfaceProps {
  readonly cornerRadius: number;
  readonly sheen?: 'regular' | 'strong' | 'none';
  readonly shadow?: Shadow;
  readonly children?: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
}

const SHEENS = {
  regular: { gradient: effects.accentSheen, highlight: effects.accentHighlight },
  strong: { gradient: effects.accentSheenStrong, highlight: effects.accentHighlightStrong },
} as const;

/** A surface filled with the accent: light from the top, glow of its own color below. */
export function AccentSurface(props: AccentSurfaceProps) {
  const { cornerRadius, sheen = 'regular', shadow, children, style } = props;
  const { colors } = useTheme();
  const accent = useAnimatedColor(colors.accent);
  const shape: ViewStyle = { borderRadius: cornerRadius, borderCurve: 'continuous' };
  // The glow of its own color follows the fill when the accent changes (docs/10 #11).
  const glowOf = shadow && !shadow.color ? shadow : null;
  const fill = useAnimatedStyle(() => ({
    backgroundColor: accent.get(),
    ...(glowOf
      ? { boxShadow: `0px ${glowOf.y}px ${glowOf.blur}px ${glowOf.spread}px ${accent.get()}` }
      : {}),
  }));
  const glow =
    shadow?.color === undefined ? undefined : { boxShadow: dropShadow(shadow, shadow.color) };
  const light = sheen === 'none' ? null : SHEENS[sheen];
  return (
    <Animated.View style={[shape, glow, style, fill]}>
      {light ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            shape,
            {
              backgroundImage: sheenGradient(light.gradient),
              boxShadow: topHighlight(light.highlight),
            },
          ]}
        />
      ) : null}
      {children}
    </Animated.View>
  );
}
