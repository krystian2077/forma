import { duration, enterOffset, spring } from '@forma/design';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown, withSpring } from 'react-native-reanimated';

import { useMotion } from './motion/MotionProvider';

interface AppearProps {
  /** Position in the cascade: every step starts 30 ms after the previous one. */
  readonly index?: number;
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
}

/** Content settling in on the first visit to a screen (docs/10). */
export function Appear({ index = 0, children, style }: AppearProps) {
  const motion = useMotion();
  const entering =
    motion === 'calm'
      ? FadeIn.duration(duration.crossfade)
      : FadeInDown.duration(duration.base)
          .delay(index * duration.cascade)
          .withInitialValues({ opacity: 0, transform: [{ translateY: enterOffset }] });
  return (
    <Animated.View {...(motion === 'none' ? {} : { entering })} style={style}>
      {children}
    </Animated.View>
  );
}

const RISING_FROM = 0.98;

/** Opacity and a slight growth on the smooth spring: a card taking the place of another one. */
const rise = () => {
  'worklet';
  return {
    initialValues: { opacity: 0, transform: [{ scale: RISING_FROM }] },
    animations: {
      opacity: withSpring(1, spring.smooth),
      transform: [{ scale: withSpring(1, spring.smooth) }],
    },
  };
};

/** A card that comes in place of another one while the screen is open (docs/10 #14). */
export function Arrive({ children, style }: Omit<AppearProps, 'index'>) {
  const motion = useMotion();
  const entering = motion === 'calm' ? FadeIn.duration(duration.crossfade) : rise;
  return (
    <Animated.View {...(motion === 'none' ? {} : { entering })} style={style}>
      {children}
    </Animated.View>
  );
}
