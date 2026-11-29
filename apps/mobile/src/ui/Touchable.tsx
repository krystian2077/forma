import { pressScale } from '@forma/design';
import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useMotion } from './motion/MotionProvider';
import { useHaptics } from './feedback/HapticsProvider';
import { useSpring } from './motion/useSpring';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const REDUCED_PRESS_OPACITY = 0.7;

type Feedback = 'press' | 'selection' | 'none';

export interface TouchableProps extends Omit<PressableProps, 'style' | 'children' | 'onPress'> {
  readonly onPress?: (() => void) | undefined;
  readonly scale?: keyof typeof pressScale;
  readonly feedback?: Feedback;
  readonly style?: StyleProp<ViewStyle>;
  readonly children?: ReactNode;
}

/** Every tappable surface: springs on touch-down, vibrates on release (docs/10 #1). */
export function Touchable(props: TouchableProps) {
  const { onPress, scale = 'button', feedback = 'none', style, children, ...rest } = props;
  const haptics = useHaptics();
  const springTo = useSpring();
  const isReduced = useMotion() !== 'full';
  const pressed = useSharedValue(0);
  const target = pressScale[scale];
  // The animated style comes last, so it has to keep the dimming of a disabled button.
  const resting = Number(StyleSheet.flatten(style)?.opacity ?? 1);

  const animatedStyle = useAnimatedStyle(() => {
    const amount = pressed.get();
    return isReduced
      ? { opacity: resting * (1 - amount * (1 - REDUCED_PRESS_OPACITY)) }
      : { transform: [{ scale: 1 - amount * (1 - target) }] };
  });

  const handlePress = (): void => {
    if (feedback !== 'none') haptics[feedback]();
    onPress?.();
  };

  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      onPressIn={() => pressed.set(springTo(1, 'press'))}
      onPressOut={() => pressed.set(springTo(0, 'press'))}
      onPress={handlePress}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}
