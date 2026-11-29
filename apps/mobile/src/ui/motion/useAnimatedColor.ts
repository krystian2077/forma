import { duration } from '@forma/design';
import { useEffect } from 'react';
import {
  interpolateColor,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type DerivedValue,
} from 'react-native-reanimated';

/** Follows a theme color and cross-fades to the new one when it changes (docs/10 #11). */
export function useAnimatedColor(color: string): DerivedValue<string> {
  const isReduced = useReducedMotion();
  const from = useSharedValue(color);
  const to = useSharedValue(color);
  const progress = useSharedValue(1);

  useEffect(() => {
    if (to.get() === color) return;
    from.set(interpolateColor(progress.get(), [0, 1], [from.get(), to.get()]));
    to.set(color);
    progress.set(0);
    const time = isReduced ? duration.crossfade : duration.base;
    progress.set(withTiming(1, { duration: time }));
  }, [color, from, to, progress, isReduced]);

  return useDerivedValue(() => interpolateColor(progress.get(), [0, 1], [from.get(), to.get()]));
}
