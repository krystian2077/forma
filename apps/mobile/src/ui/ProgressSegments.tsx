import { radius, size } from '@forma/design';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useAnimatedColor } from './motion/useAnimatedColor';
import { useSpring } from './motion/useSpring';
import { makeStyles } from './theme/makeStyles';
import { useTheme } from './theme/ThemeProvider';

interface ProgressSegmentsProps {
  readonly total: number;
  readonly completed: number;
  /** When what is done is not simply everything before the current one. */
  readonly states?: readonly ('done' | 'current' | 'open')[];
  readonly accessibilityLabel: string;
}

const IN_PROGRESS_OPACITY = 0.45;

function segmentFill(index: number, completed: number): number {
  if (index < completed) return 1;
  return index === completed ? IN_PROGRESS_OPACITY : 0;
}

const STATE_FILL = { done: 1, current: IN_PROGRESS_OPACITY, open: 0 };

export function ProgressSegments(props: ProgressSegmentsProps) {
  const { total, completed, states, accessibilityLabel } = props;
  const styles = useStyles();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: total, now: completed }}
      style={styles.row}
    >
      {Array.from({ length: total }, (_, index) => (
        <Segment
          key={index}
          fill={states ? STATE_FILL[states[index] ?? 'open'] : segmentFill(index, completed)}
        />
      ))}
    </View>
  );
}

function Segment({ fill }: { readonly fill: number }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const springTo = useSpring();
  const accent = useAnimatedColor(colors.accent);
  const opacity = useSharedValue(fill);
  useEffect(() => {
    opacity.set(springTo(fill, 'smooth'));
  }, [fill, opacity, springTo]);
  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    backgroundColor: accent.get(),
  }));
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, style]} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: { flexDirection: 'row', gap: 5 },
  track: {
    flex: 1,
    height: size.progressHeight,
    borderRadius: radius.progress,
    backgroundColor: colors.fill2,
    overflow: 'hidden',
  },
  fill: { flex: 1 },
}));
