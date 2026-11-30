import { radius } from '@forma/design';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useAnimatedColor } from './motion/useAnimatedColor';
import { useSpring } from './motion/useSpring';
import { makeStyles } from './theme/makeStyles';
import { useTheme } from './theme/ThemeProvider';

const HEIGHT = 8;
const OVERHANG = 4;

interface MeterProps {
  /** 0 to 1. */
  readonly share: number;
  readonly tone?: 'accent' | 'soft' | 'warning';
  /** A line across, 0 to 1. */
  readonly mark?: number;
}

const COLORS = { accent: 'accent', soft: 'accentMuted', warning: 'warning' } as const;

/** A bar that fills from the left when it appears. Decorative: the row around it has the number. */
export function Meter({ share, tone = 'accent', mark }: MeterProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const color = useAnimatedColor(colors[COLORS[tone]]);
  const springTo = useSpring();
  const fill = useSharedValue(0);
  const target = Math.min(1, Math.max(0, share));
  useEffect(() => {
    fill.set(springTo(target, 'gentle'));
  }, [target, fill, springTo]);
  const style = useAnimatedStyle(() => ({
    width: `${fill.get() * 100}%`,
    backgroundColor: color.get(),
  }));
  return (
    <View style={styles.meter} accessibilityElementsHidden>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, style]} />
      </View>
      {mark === undefined ? null : <View style={[styles.mark, { left: `${mark * 100}%` }]} />}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  meter: { flex: 1, justifyContent: 'center' },
  track: {
    height: HEIGHT,
    borderRadius: radius.progress,
    backgroundColor: colors.fill1,
    overflow: 'hidden',
  },
  fill: { height: HEIGHT, borderRadius: radius.progress },
  mark: {
    position: 'absolute',
    width: 1.5,
    top: '50%',
    height: HEIGHT + 2 * OVERHANG,
    marginTop: -(HEIGHT / 2 + OVERHANG),
    backgroundColor: colors.textTertiary,
  },
}));
