import { duration } from '@forma/design';
import { useEffect } from 'react';
import {
  interpolateColor,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type DerivedValue,
} from 'react-native-reanimated';

import { useMotion } from './MotionProvider';

const CROSSFADE = { full: duration.base, calm: duration.crossfade, none: 0 };

/** Follows a theme color and cross-fades to the new one when it changes (docs/10 #11). */
export function useAnimatedColor(color: string): DerivedValue<string> {
  const motion = useMotion();
  const from = useSharedValue(color);
  const to = useSharedValue(color);
  const progress = useSharedValue(1);

  useEffect(() => {
    if (to.get() === color) return;
    from.set(interpolateColor(progress.get(), [0, 1], [from.get(), to.get()]));
    to.set(color);
    progress.set(0);
    progress.set(withTiming(1, { duration: CROSSFADE[motion] }));
  }, [color, from, to, progress, motion]);

  return useDerivedValue(() => interpolateColor(progress.get(), [0, 1], [from.get(), to.get()]));
}
