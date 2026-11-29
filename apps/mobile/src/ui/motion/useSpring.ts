import { duration, spring } from '@forma/design';
import { useCallback } from 'react';
import { withSpring, withTiming } from 'react-native-reanimated';

import { useMotion } from './MotionProvider';

export type SpringName = keyof typeof spring;

/** Springs normally; jumps with a short fade-length timing under "Reduce Motion". */
export function useSpring(): (value: number, name?: SpringName) => number {
  const motion = useMotion();
  return useCallback(
    (value, name = 'snappy') =>
      motion === 'full'
        ? withSpring(value, spring[name])
        : withTiming(value, { duration: motion === 'calm' ? duration.fast : 0 }),
    [motion],
  );
}
