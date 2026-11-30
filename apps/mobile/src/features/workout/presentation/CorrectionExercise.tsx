import { spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListGroup, makeStyles, Symbol, Text, Touchable, useHaptics } from '@/ui';

import type { CorrectedExercise, CorrectedSet } from '../domain/correction';
import type { CellKey, DraftShape, Field, Side } from '../domain/setDraft';
import { useCorrectionStore } from './CorrectionContext';
import type { Report } from './useReveal';

const CELL = 38;
const HANDLE = 18;
const MINUS = 22;

const fieldsOf = ({ kind }: DraftShape): readonly Field[] =>
  kind === 'weight_reps' ? ['kg', 'reps'] : ['reps'];
const sidesOf = ({ isUnilateral }: DraftShape): readonly Side[] =>
  isUnilateral ? ['left', 'right'] : ['both'];

interface CellProps {
  readonly exercise: string;
  readonly set: CorrectedSet;
  readonly cell: CellKey;
  readonly label: string;
  readonly isActive: boolean;
}

function Cell({ exercise, set, cell, label, isActive }: CellProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useCorrectionStore();
  const haptics = useHaptics();
  const text = set.draft.cells[cell] ?? '';
  const touch = () => {
    haptics.selection();
    store.touch({ exercise, set: set.key, cell });
  };
  return (
    <Touchable
      accessibilityLabel={label}
      accessibilityValue={{ text: text || t('workout.emptyField') }}
      accessibilityState={{ selected: isActive }}
      scale="none"
      onPress={touch}
      style={[styles.cell, isActive && styles.active]}
    >
      <Text variant="bodyRowStrong" color={text ? 'text' : 'textQuaternary'}>
        {text || '–'}
      </Text>
    </Touchable>
  );
}

interface SetLineProps {
  readonly exercise: CorrectedExercise;
  readonly shape: DraftShape;
  readonly set: CorrectedSet;
  readonly side: Side;
  readonly label: string;
  readonly isTyped: boolean;
}

function SetLine({ exercise, shape, set, side, label, isTyped }: SetLineProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useCorrectionStore();
  const isFirst = side !== 'right';
  const spoken = side === 'both' ? [label] : [label, t(`workout.spoken.${side}`)];
  const fields = fieldsOf(shape);
  return (
    <View style={styles.line}>
      {isFirst ? (
        <Touchable
          accessibilityLabel={`${t('workout.remove')}: ${label}`}
          feedback="selection"
          hitSlop={10}
          onPress={() => store.removeSet(exercise.key, set.key)}
          style={styles.minus}
        >
          <View style={styles.dash} />
        </Touchable>
      ) : (
        <View style={styles.noMinus} />
      )}
      <Text
        variant="callout"
        color="textSecondary"
        style={styles.label}
        accessibilityElementsHidden
      >
        {side === 'both' ? label : `${isFirst ? label : ''} ${t(`workout.grid.${side}`)}`.trim()}
      </Text>
      {fields.map((field, index) => {
        const cell = `${side}.${field}` as const;
        return (
          <View key={field} style={styles.field}>
            {index > 0 ? (
              <Text variant="callout" color="textSecondary" accessibilityElementsHidden>
                ×
              </Text>
            ) : null}
            <Cell
              exercise={exercise.key}
              set={set}
              cell={cell}
              label={[...spoken, t(`workout.spoken.${field}`)].join(', ')}
              isActive={isTyped && set.draft.active === cell}
            />
          </View>
        );
      })}
    </View>
  );
}

interface CorrectionExerciseProps {
  readonly exercise: CorrectedExercise;
  readonly activeSet: string | null;
  readonly report: Report;
  readonly onOrder: (() => void) | null;
}

export function CorrectionExercise({
  exercise,
  activeSet,
  report,
  onOrder,
}: CorrectionExerciseProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useCorrectionStore();
  const { shape, sets, name, key } = exercise;
  const labelOf = (set: CorrectedSet) =>
    set.isWarmup
      ? t('workout.warmup')
      : t('workout.setNumber', {
          number: sets.filter(({ isWarmup }) => !isWarmup).indexOf(set) + 1,
        });
  return (
    <View style={styles.exercise} onLayout={report(key, '')}>
      <View style={styles.head}>
        <Text variant="headline" accessibilityRole="header" style={styles.grow}>
          {name}
        </Text>
        {onOrder ? (
          <Touchable
            accessibilityLabel={`${t('correction.order')}: ${name}`}
            hitSlop={13}
            onPress={onOrder}
          >
            <Symbol name="line.3.horizontal" size={HANDLE} color="textTertiary" />
          </Touchable>
        ) : null}
      </View>
      {shape && sets.length > 0 ? (
        <View onLayout={report(`${key} sets`, key)}>
          <ListGroup>
            {sets.map((set) => (
              <View key={set.key} style={styles.set} onLayout={report(set.key, `${key} sets`)}>
                {sidesOf(shape).map((side) => (
                  <SetLine
                    key={side}
                    exercise={exercise}
                    shape={shape}
                    set={set}
                    side={side}
                    label={labelOf(set)}
                    isTyped={activeSet === set.key}
                  />
                ))}
              </View>
            ))}
          </ListGroup>
        </View>
      ) : null}
      {shape ? (
        <Touchable
          accessibilityLabel={`${t('workout.addSet')}: ${name}`}
          hitSlop={12}
          onPress={() => store.addSet(key)}
          style={styles.add}
        >
          <Text variant="subheadStrong" color="accent">
            {`+ ${t('workout.set')}`}
          </Text>
        </Touchable>
      ) : (
        <Text variant="footnote" color="textSecondary" style={styles.add}>
          {t('correction.unsupported')}
        </Text>
      )}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  exercise: { gap: spacing.x8, marginTop: spacing.x8 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.x4 },
  grow: { flex: 1 },
  set: { paddingVertical: spacing.x4 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x10,
    paddingHorizontal: spacing.x14,
    paddingVertical: spacing.x4,
  },
  minus: {
    width: MINUS,
    height: MINUS,
    borderRadius: MINUS / 2,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noMinus: { width: MINUS },
  dash: { width: 10, height: 2.5, borderRadius: 2, backgroundColor: colors.white },
  label: { minWidth: 56 },
  field: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.x10 },
  cell: {
    flex: 1,
    minHeight: CELL,
    borderRadius: 11,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: { boxShadow: `0px 0px 0px 2px ${colors.accent}` },
  add: { paddingHorizontal: spacing.x4, alignSelf: 'flex-start' },
}));
