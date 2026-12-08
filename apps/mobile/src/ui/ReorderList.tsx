import { layout, spacing } from '@forma/design';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import { Card } from './Card';
import { Symbol } from './Symbol';
import { Text } from './Text';
import { makeStyles } from './theme/makeStyles';
import { Touchable } from './Touchable';
import { useDrag, useReorderRow, type Drag, type ReorderLabels } from './useReorder';

const HANDLE_ICON = 15;

export interface ReorderItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  /** Drawn in place of the title and subtitle, which the control then speaks for. */
  readonly content?: ReactNode;
  readonly control: ReactNode;
  readonly onPress?: () => void;
}

interface RowProps {
  readonly item: ReorderItem;
  readonly index: number;
  readonly count: number;
  readonly drag: Drag;
  readonly labels: ReorderLabels;
  readonly onMove: (from: number, to: number) => void;
}

function Title({ item: { title, subtitle, content, onPress } }: { readonly item: ReorderItem }) {
  const styles = useStyles();
  if (content) {
    return (
      <View style={styles.still} accessibilityElementsHidden>
        {content}
      </View>
    );
  }
  if (!onPress) {
    return (
      <View style={styles.still} accessibilityElementsHidden>
        <Text>{title}</Text>
        {subtitle ? (
          <Text variant="footnote" color="textSecondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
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
  const { title } = item;
  const row = useReorderRow({ index, count, drag, labels, title, onMove });
  return (
    <Animated.View
      onLayout={row.onLayout}
      style={[styles.row, index > 0 && styles.separator, row.style]}
    >
      <GestureDetector gesture={row.pan}>
        <View {...row.handle} style={styles.handle}>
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
  const drag = useDrag();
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
  still: { flex: 1, paddingRight: spacing.x12, gap: spacing.x2 },
  texts: { flex: 1, gap: spacing.x2, paddingVertical: spacing.x6 },
}));
