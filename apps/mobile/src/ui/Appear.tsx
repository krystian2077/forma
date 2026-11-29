import { duration, enterOffset } from '@forma/design';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';

interface AppearProps {
  /** Position in the cascade: every step starts 30 ms after the previous one. */
  readonly index?: number;
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
}

/** Content settling in on the first visit to a screen (docs/10). */
export function Appear({ index = 0, children, style }: AppearProps) {
  const isReduced = useReducedMotion();
  const entering = isReduced
    ? FadeIn.duration(duration.crossfade)
    : FadeInDown.duration(duration.base)
        .delay(index * duration.cascade)
        .withInitialValues({ opacity: 0, transform: [{ translateY: enterOffset }] });
  return (
    <Animated.View entering={entering} style={style}>
      {children}
    </Animated.View>
  );
}
