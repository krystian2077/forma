import { layout, radius, spacing } from '@forma/design';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeOut, LinearTransition, ZoomIn, ZoomOut } from 'react-native-reanimated';

import { Card } from './Card';
import { Jiggle } from './Jiggle';
import { useMotion } from './motion/MotionProvider';
import { Symbol } from './Symbol';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';
import { Touchable } from './Touchable';
import { useLargeText } from './useLargeText';
import { useReorderRow, type Drag, type ReorderLabels } from './useReorder';

const BADGE = 26;
const HELD_SCALE = 1.03;
const HANDLE_ICON = 16;

interface BodyProps {
  readonly title: string;
  readonly detail: string;
  /** In the accent color, under the detail. */
  readonly note?: string | undefined;
  readonly control?: ReactNode;
  readonly handle?: ReactNode;
}

function Body({ title, detail, note, control, handle }: BodyProps) {
  const styles = useStyles();
  const isLarge = useLargeText();
  return (
    <Card style={[styles.card, isLarge && styles.tall]}>
      <View style={[styles.texts, isLarge && styles.wide]}>
        <Text variant="bodyRowStrong">{title}</Text>
        <Text variant="footnote" color="textSecondary">
          {detail}
        </Text>
        {note ? (
          <Text variant="caption" color="accent">
            {note}
          </Text>
        ) : null}
      </View>
      {control}
      {handle}
    </Card>
  );
}

/** A card that always stays where it is. */
export function LockedCard({ title, detail }: Pick<BodyProps, 'title' | 'detail'>) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Body title={title} detail={detail} />
      <View style={[styles.badge, styles.lock]} pointerEvents="none">
        <Symbol name="lock.fill" size={11} color="textOnCardDim" />
      </View>
    </View>
  );
}

interface EditCardProps extends Omit<BodyProps, 'handle'> {
  readonly index: number;
  readonly count: number;
  readonly drag: Drag;
  readonly labels: ReorderLabels & { readonly remove: string };
  readonly onMove: (from: number, to: number) => void;
  readonly onRemove: () => void;
}

/** A card in the edit mode: it trembles, moves, and can be taken away. */
export function EditCard(props: EditCardProps) {
  const { index, count, drag, labels, onMove, onRemove, ...body } = props;
  const styles = useStyles();
  const isFull = useMotion() === 'full';
  const row = useReorderRow({
    index,
    count,
    drag,
    labels,
    title: body.title,
    scale: HELD_SCALE,
    onMove,
  });
  const motion = isFull
    ? { entering: ZoomIn, exiting: ZoomOut, layout: LinearTransition.springify() }
    : { exiting: FadeOut };
  return (
    <Animated.View {...motion}>
      <Animated.View onLayout={row.onLayout} style={[styles.row, row.style]}>
        <Jiggle index={index}>
          <Body
            {...body}
            handle={
              <GestureDetector gesture={row.pan}>
                <View {...row.handle} style={styles.handle}>
                  <Symbol name="line.3.horizontal" size={HANDLE_ICON} color="textTertiary" />
                </View>
              </GestureDetector>
            }
          />
          <Touchable
            accessibilityLabel={`${labels.remove}: ${body.title}`}
            feedback="selection"
            hitSlop={(layout.minTouchTarget - BADGE) / 2}
            onPress={onRemove}
            style={[styles.badge, styles.remove]}
          >
            <View style={styles.minus} />
          </Touchable>
        </Jiggle>
      </Animated.View>
    </Animated.View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: { paddingBottom: spacing.x14 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x10,
    minHeight: 68,
    paddingVertical: spacing.x14,
    paddingLeft: spacing.x16,
    paddingRight: spacing.x4,
    borderRadius: radius.card,
  },
  tall: { flexWrap: 'wrap' },
  texts: { flex: 1, minWidth: 0, gap: spacing.x2 },
  wide: { flexBasis: '70%' },
  handle: { width: 40, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: -8,
    left: -8,
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lock: { backgroundColor: colors.fill3 },
  remove: { backgroundColor: colors.danger },
  minus: { width: 11, height: 2.5, borderRadius: 2, backgroundColor: colors.white },
}));
