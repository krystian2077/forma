import { radius, spacing } from '@forma/design';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useAnimatedColor } from '../motion/useAnimatedColor';
import { useSpring } from '../motion/useSpring';
import { useTheme } from '../theme/ThemeProvider';

import { barShares } from './chartGeometry';

interface BarChartProps {
  readonly values: readonly number[];
  readonly currentIndex: number;
  readonly height: number;
  readonly accessibilityLabel: string;
}

export function BarChart({ values, currentIndex, height, accessibilityLabel }: BarChartProps) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ height, flexDirection: 'row', alignItems: 'flex-end', gap: spacing.x6 }}
    >
      {barShares(values).map((share, index) => (
        <Bar key={index} target={share * height} isCurrent={index === currentIndex} />
      ))}
    </View>
  );
}

interface BarProps {
  readonly target: number;
  readonly isCurrent: boolean;
}

function Bar({ target, isCurrent }: BarProps) {
  const { colors } = useTheme();
  const color = useAnimatedColor(isCurrent ? colors.accent : colors.accentMuted);
  const springTo = useSpring();
  const height = useSharedValue(0);
  useEffect(() => {
    height.set(springTo(target, 'gentle'));
  }, [target, height, springTo]);
  const style = useAnimatedStyle(() => ({ height: height.get(), backgroundColor: color.get() }));
  return (
    <Animated.View
      style={[{ flex: 1, borderRadius: radius.bar, borderCurve: 'continuous' }, style]}
    />
  );
}
