import { duration, enterOffset } from '@forma/design';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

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
