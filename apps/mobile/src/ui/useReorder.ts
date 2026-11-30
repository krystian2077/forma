import { useMemo, useState } from 'react';
import type { AccessibilityActionEvent, LayoutChangeEvent } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useHaptics } from './feedback/HapticsProvider';
import { useSpring } from './motion/useSpring';
import { stepOf, targetOf } from './reorder';

const NONE = -1;

export interface ReorderLabels {
  readonly handle: string;
  readonly up: string;
  readonly down: string;
}

export interface Drag {
  readonly from: SharedValue<number>;
  readonly to: SharedValue<number>;
  readonly distance: SharedValue<number>;
  readonly height: SharedValue<number>;
}

/** One for a whole list. */
export function useDrag(): Drag {
  const from = useSharedValue(NONE);
  const to = useSharedValue(NONE);
  const distance = useSharedValue(0);
  const height = useSharedValue(0);
  const [drag] = useState<Drag>(() => ({ from, to, distance, height }));
  return drag;
}

interface RowOptions {
  readonly index: number;
  readonly count: number;
  readonly drag: Drag;
  readonly labels: ReorderLabels;
  readonly title: string;
  /** Of the held row. */
  readonly scale?: number;
  readonly onMove: (from: number, to: number) => void;
}

/** A row dragged by its handle; a screen reader moves it with actions instead. */
export function useReorderRow(options: RowOptions) {
  const { index, count, drag, labels, title, scale = 1, onMove } = options;
  const haptics = useHaptics();
  const springTo = useSpring();
  const { from, to, distance, height } = drag;

  const aside = useDerivedValue(() => {
    const step = from.get() === NONE ? 0 : stepOf(index, from.get(), to.get());
    // Back home at once after the drop: by then the list itself has the new order.
    return from.get() === NONE ? 0 : springTo(step * height.get(), 'snappy');
  });
  const style = useAnimatedStyle(() => {
    const isHeld = from.get() === index;
    return {
      transform: [
        { translateY: isHeld ? distance.get() : aside.get() },
        { scale: isHeld ? scale : 1 },
      ],
      zIndex: isHeld ? 1 : 0,
      opacity: isHeld ? 0.92 : 1,
    };
  });

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .onStart(() => {
          'worklet';
          from.set(index);
          to.set(index);
          distance.set(0);
          scheduleOnRN(haptics.selection);
        })
        .onUpdate(({ translationY }) => {
          'worklet';
          distance.set(translationY);
          const next = targetOf({
            from: index,
            distance: translationY,
            height: height.get(),
            count,
          });
          if (next === to.get()) return;
          to.set(next);
          scheduleOnRN(haptics.selection);
        })
        .onFinalize(() => {
          'worklet';
          if (from.get() !== index) return;
          const end = to.get();
          from.set(NONE);
          distance.set(0);
          if (end !== index) scheduleOnRN(onMove, index, end);
        }),
    [index, count, from, to, distance, height, haptics, onMove],
  );

  const onLayout = ({ nativeEvent }: LayoutChangeEvent) => height.set(nativeEvent.layout.height);
  const handle = {
    accessible: true,
    accessibilityLabel: `${labels.handle}: ${title}`,
    accessibilityActions: [
      ...(index > 0 ? [{ name: 'up', label: labels.up }] : []),
      ...(index < count - 1 ? [{ name: 'down', label: labels.down }] : []),
    ],
    onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) =>
      onMove(index, nativeEvent.actionName === 'up' ? index - 1 : index + 1),
  };
  return { style, pan, onLayout, handle };
}
