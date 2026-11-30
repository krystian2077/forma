import { layout, spacing } from '@forma/design';
import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Card } from './Card';
import { useHaptics } from './feedback/HapticsProvider';
import { useSpring } from './motion/useSpring';
import { stepOf, targetOf } from './reorder';
import { Symbol } from './Symbol';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';
import { Touchable } from './Touchable';

const HANDLE_ICON = 15;
const NONE = -1;

export interface ReorderItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly control: ReactNode;
  readonly onPress?: () => void;
}

interface ReorderLabels {
  readonly handle: string;
  readonly up: string;
  readonly down: string;
}

interface Drag {
  readonly from: SharedValue<number>;
  readonly to: SharedValue<number>;
  readonly distance: SharedValue<number>;
  readonly height: SharedValue<number>;
}

interface RowProps {
  readonly item: ReorderItem;
  readonly index: number;
  readonly count: number;
  readonly drag: Drag;
  readonly labels: ReorderLabels;
  readonly onMove: (from: number, to: number) => void;
}

function Title({ item: { title, subtitle, onPress } }: { readonly item: ReorderItem }) {
  const styles = useStyles();
  if (!onPress) {
    return (
      <Text style={styles.title} accessibilityElementsHidden>
        {title}
      </Text>
    );
  }
  return (
    <Touchable
      accessibilityLabel={[title, subtitle].filter(Boolean).join(', ')}
      scale="card"
      onPress={onPress}
      onLongPress={onPress}
      style={styles.texts}
    >
      <Text variant="bodyRowStrong">{title}</Text>
      {subtitle ? (
        <Text variant="footnote" color="textSecondary">
          {subtitle}
        </Text>
      ) : null}
    </Touchable>
  );
}

function Row({ item, index, count, drag, labels, onMove }: RowProps) {
  const styles = useStyles();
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
      transform: [{ translateY: isHeld ? distance.get() : aside.get() }],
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

  const act = ({ nativeEvent }: AccessibilityActionEvent) =>
    onMove(index, nativeEvent.actionName === 'up' ? index - 1 : index + 1);

  return (
    <Animated.View
      onLayout={({ nativeEvent }) => height.set(nativeEvent.layout.height)}
      style={[styles.row, index > 0 && styles.separator, style]}
    >
      <GestureDetector gesture={pan}>
        <View
          accessible
          accessibilityLabel={`${labels.handle}: ${item.title}`}
          accessibilityActions={[
            ...(index > 0 ? [{ name: 'up', label: labels.up }] : []),
            ...(index < count - 1 ? [{ name: 'down', label: labels.down }] : []),
          ]}
          onAccessibilityAction={act}
          style={styles.handle}
        >
          <Symbol name="line.3.horizontal" size={HANDLE_ICON} color="textQuaternary" />
        </View>
      </GestureDetector>
      <Title item={item} />
      {item.control}
    </Animated.View>
  );
}

interface ReorderListProps {
  readonly items: readonly ReorderItem[];
  readonly labels: ReorderLabels;
  readonly onMove: (from: number, to: number) => void;
}

/** Rows dragged by their handles; a screen reader moves them with actions instead. */
export function ReorderList({ items, labels, onMove }: ReorderListProps) {
  const from = useSharedValue(NONE);
  const to = useSharedValue(NONE);
  const distance = useSharedValue(0);
  const height = useSharedValue(0);
  const [drag] = useState<Drag>(() => ({ from, to, distance, height }));
  return (
    <Card>
      {items.map((item, index) => (
        <Row
          key={item.id}
          item={item}
          index={index}
          count={items.length}
          drag={drag}
          labels={labels}
          onMove={onMove}
        />
      ))}
    </Card>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.rowMinHeight,
    paddingRight: spacing.x16,
    paddingVertical: 6,
  },
  separator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator },
  handle: {
    width: 44,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, paddingRight: spacing.x12 },
  texts: { flex: 1, gap: spacing.x2, paddingVertical: spacing.x6 },
}));
