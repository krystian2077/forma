import { radius, size, spacing } from '@forma/design';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { FadeInUp, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Card, CheckCircle, makeStyles, Text, Touchable, useMotion } from '@/ui';

import {
  fieldsOf,
  shownText,
  sideText,
  sidesOf,
  textsOf,
  type DraftShape,
  type Side,
} from '../domain/setDraft';
import type { Row } from '../domain/setGrid';
import { rowKey, useGridPlace, useRowPlace } from './RowScroll';
import { DraftCell, StillCell } from './SetCell';
import { useWorkout, useWorkoutStore } from './WorkoutContext';

/** The columns are narrow, and the fields below say the same to a screen reader. */
const HEADING_SCALE = 1.2;
const FUTURE_OPACITY = 0.5;

function Heading({ shape }: { readonly shape: DraftShape }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const labels = [
    t(shape.isUnilateral ? 'workout.grid.side' : 'workout.grid.set'),
    ...fieldsOf(shape).map((field) => {
      const label = t(`workout.grid.${field}`);
      return field === 'kg'
        ? shownText('kg', label, shape.load).replace(/^(.)(?=kg)/, '$1 ')
        : label;
    }),
  ];
  return (
    <View style={styles.heading} accessibilityElementsHidden>
      {labels.map((label, index) => (
        <View key={label} style={index === 0 ? styles.edge : styles.middle}>
          <Text
            variant="captionCaps"
            color="textTertiary"
            align="center"
            isUppercase
            maxFontSizeMultiplier={HEADING_SCALE}
          >
            {label}
          </Text>
        </View>
      ))}
      <View style={styles.edge} />
    </View>
  );
}

interface LineProps {
  readonly row: Row;
  readonly shape: DraftShape;
  readonly side: Side;
}

/** One line of numbers: a whole set, or one side of it. */
function Line({ row, shape, side }: LineProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const isTyped = row.state === 'active' || row.state === 'editing';
  const isSaved = row.state === 'saved';
  const texts = row.values ? textsOf(row.values)[side] : undefined;
  const label = side === 'both' ? row.label : t(`workout.grid.${side}`);
  const spoken = [t('workout.setNumber', { number: row.label })];
  if (side !== 'both') spoken.push(t(`workout.spoken.${side}`));
  return (
    <View style={[styles.line, side !== 'both' && styles.sideLine]}>
      <View style={styles.edge}>
        <Text
          variant={side === 'both' ? 'body' : 'footnoteStrong'}
          color={isTyped && side === 'both' ? 'text' : 'textSecondary'}
          align="center"
          accessibilityElementsHidden
        >
          {label}
        </Text>
      </View>
      {fieldsOf(shape).map((field) =>
        isTyped ? (
          <DraftCell
            key={field}
            cell={`${side}.${field}`}
            isSide={side !== 'both'}
            label={[...spoken, t(`workout.spoken.${field}`)].join(', ')}
          />
        ) : (
          <StillCell
            key={field}
            isSide={side !== 'both'}
            text={shownText(field, texts?.[field] ?? '', row.values?.[side]?.load)}
          />
        ),
      )}
      <View style={styles.edge}>
        <CheckCircle isChecked={isSaved} />
      </View>
    </View>
  );
}

const SetRow = memo(function SetRow({ row, shape }: Pick<LineProps, 'row' | 'shape'>) {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useWorkoutStore();
  const onLayout = useRowPlace(rowKey(row));
  const isFull = useMotion() === 'full';
  const spoken = Object.values(row.values ?? {})
    .map((side) => sideText(side).replace(/\u00a0/g, ' '))
    .join(', ');
  const lines = (
    <>
      {shape.isUnilateral ? (
        <Text
          variant="captionStrong"
          color={row.state === 'active' ? 'text' : 'textSecondary'}
          style={styles.caption}
        >
          {t('workout.setNumber', { number: row.label })}
        </Text>
      ) : null}
      {sidesOf(shape).map((side) => (
        <Line key={side} row={row} shape={shape} side={side} />
      ))}
    </>
  );
  const animation = isFull
    ? { entering: FadeInUp, exiting: FadeOut, layout: LinearTransition.springify() }
    : {};
  return (
    <Animated.View {...animation} testID="row" onLayout={onLayout}>
      <View style={row.state === 'future' ? styles.future : undefined}>
        {row.state === 'saved' ? (
          <Touchable
            accessibilityLabel={`${t('workout.setNumber', { number: row.label })}, ${spoken}`}
            accessibilityHint={t('workout.editHint')}
            scale="card"
            onPress={() => store.edit(row.slot)}
          >
            {lines}
          </Touchable>
        ) : (
          lines
        )}
      </View>
    </Animated.View>
  );
});

export function SetGrid() {
  const styles = useStyles();
  const onLayout = useGridPlace();
  const rows = useWorkout((view) => view?.rows);
  const shape = useWorkout((view) => view?.exercise.shape ?? null);
  if (!rows || !shape) return null;
  return (
    <View onLayout={onLayout} style={styles.place}>
      <Card cornerRadius={radius.setGrid} style={styles.grid}>
        <Heading shape={shape} />
        {rows.map((row) => (
          <SetRow key={rowKey(row)} row={row} shape={shape} />
        ))}
      </Card>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  place: { marginTop: spacing.x14 },
  grid: { paddingHorizontal: spacing.x14, paddingVertical: spacing.x6 },
  heading: {
    flexDirection: 'row',
    gap: spacing.x10,
    paddingTop: spacing.x10,
    paddingBottom: spacing.x6,
  },
  line: {
    minHeight: size.setRow,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x10,
  },
  sideLine: { minHeight: size.setRowSide },
  edge: { width: 44, alignItems: 'center' },
  middle: { flex: 1 },
  caption: { paddingTop: spacing.x8 },
  future: { opacity: FUTURE_OPACITY },
}));
