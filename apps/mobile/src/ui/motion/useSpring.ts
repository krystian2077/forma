import { duration, spring } from '@forma/design';
import { useCallback } from 'react';
import { useReducedMotion, withSpring, withTiming } from 'react-native-reanimated';

export type SpringName = keyof typeof spring;

/** Springs normally; jumps with a short fade-length timing under "Reduce Motion". */
export function useSpring(): (value: number, name?: SpringName) => number {
  const isReduced = useReducedMotion();
  return useCallback(
    (value, name = 'snappy') =>
      isReduced ? withTiming(value, { duration: duration.fast }) : withSpring(value, spring[name]),
    [isReduced],
  );
}
