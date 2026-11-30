import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useMotion } from './motion/MotionProvider';

const DEGREES = 1.1;
const PERIOD = 320;
const PHASE = 100;

interface JiggleProps {
  readonly index: number;
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
}

/** Things that can be moved tremble (docs/10 #8), each a moment after the previous one. */
export function Jiggle({ index, children, style }: JiggleProps) {
  const isFull = useMotion() === 'full';
  const angle = useSharedValue(0);
  useEffect(() => {
    if (!isFull) return;
    const swing = withSequence(
      withTiming(DEGREES, { duration: PERIOD / 2 }),
      withTiming(-DEGREES, { duration: PERIOD / 2 }),
    );
    angle.set(withDelay((index * PHASE) % PERIOD, withRepeat(swing, -1, true)));
    return () => cancelAnimation(angle);
  }, [isFull, index, angle]);
  const animated = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}
