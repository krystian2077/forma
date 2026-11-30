import { radius, spacing } from '@forma/design';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { pluralForm } from '@/platform/format/plural';
import {
  CircleButton,
  ExerciseThumb,
  makeStyles,
  Symbol,
  Text,
  Touchable,
  useLargeText,
} from '@/ui';

import type { Exercise } from '../domain/Exercise';
import { useEquipmentName } from './useEquipmentName';

const ADD = 30;
const CHEVRON = 14;

export type Row =
  | { readonly kind: 'group'; readonly key: string; readonly title: string; readonly count: number }
  | {
      readonly kind: 'exercise';
      readonly key: string;
      readonly exercise: Exercise;
      readonly isFirst: boolean;
      readonly isLast: boolean;
    };

export const rowsOf = (exercises: readonly Exercise[], key: string): Row[] =>
  exercises.map((exercise, index) => ({
    kind: 'exercise',
    key: `${key} ${exercise.id}`,
    exercise,
    isFirst: index === 0,
    isLast: index === exercises.length - 1,
  }));

export interface Actions {
  readonly onOpen: (exercise: Exercise) => void;
  /** Absent where touching the row is all there is to do. */
  readonly onAdd?: ((exercise: Exercise) => void) | undefined;
}

interface ExerciseRowProps extends Actions {
  readonly row: Extract<Row, { kind: 'exercise' }>;
  /** Instead of the plus: "w planie". */
  readonly badge: string | null;
}

function Badge({ text }: { readonly text: string }) {
  const styles = useStyles();
  return (
    <View style={styles.badge} accessibilityElementsHidden>
      <Text variant="captionStrong" color="accent">
        {text}
      </Text>
    </View>
  );
}

interface TrailingProps {
  readonly exercise: Exercise;
  readonly badge: string | null;
  readonly onAdd: Actions['onAdd'];
}

function Trailing({ exercise, badge, onAdd }: TrailingProps) {
  const { t } = useTranslation();
  const isLarge = useLargeText();
  if (badge) return isLarge ? null : <Badge text={badge} />;
  if (!onAdd) return <Symbol name="chevron.right" size={CHEVRON} color="textQuaternary" />;
  return (
    <CircleButton
      symbol="plus"
      color="accent"
      diameter={ADD}
      iconSize={14}
      accessibilityLabel={`${t('library.add')}: ${exercise.namePl}`}
      onPress={() => onAdd(exercise)}
    />
  );
}

export const ExerciseRow = memo(function ExerciseRow({
  row,
  badge,
  onOpen,
  onAdd,
}: ExerciseRowProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const equipmentName = useEquipmentName();
  const { exercise, isFirst, isLast } = row;
  const { namePl, shortName, primaryMuscles, secondaryMuscles } = exercise;
  const equipment = equipmentName(exercise.equipmentDetail ?? exercise.equipment);
  const isLarge = useLargeText();
  const parts = [
    shortName === namePl ? '' : shortName,
    equipment,
    exercise.isUnilateral ? t('plan.oneSide') : '',
  ].filter(Boolean);
  const detail = parts.join(' · ');
  return (
    <View style={[styles.row, isFirst && styles.first, isLast && styles.last]}>
      {isFirst ? null : <View style={styles.separator} />}
      <View style={styles.line}>
        <Touchable
          accessibilityLabel={[namePl, detail, badge].filter(Boolean).join(', ')}
          scale="card"
          onPress={() => onOpen(exercise)}
          style={styles.touch}
        >
          <ExerciseThumb main={primaryMuscles} helping={secondaryMuscles} />
          <View style={styles.texts}>
            <Text variant="subheadStrong">{namePl}</Text>
            <Text variant="footnote" color="textSecondary" numberOfLines={1}>
              {detail}
            </Text>
            {isLarge && badge ? <Badge text={badge} /> : null}
          </View>
        </Touchable>
        {<Trailing exercise={exercise} badge={badge} onAdd={onAdd} />}
      </View>
    </View>
  );
});

export function GroupRow({ title, count }: { readonly title: string; readonly count: number }) {
  const { t, i18n } = useTranslation();
  const styles = useStyles();
  return (
    <View style={styles.group}>
      <Text variant="headline" accessibilityRole="header">
        {title}
      </Text>
      <Text variant="footnote" color="textSecondary">
        {t(`workout.exercises.${pluralForm(count, i18n.language)}`, { count })}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  group: {
    marginTop: spacing.x16,
    marginBottom: spacing.x8,
    paddingHorizontal: spacing.x4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  row: { backgroundColor: colors.card[0], overflow: 'hidden', borderCurve: 'continuous' },
  first: { borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card },
  last: { borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator },
  line: { flexDirection: 'row', alignItems: 'center', paddingRight: spacing.x14 },
  touch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x12,
    paddingVertical: 9,
    paddingLeft: spacing.x14,
    paddingRight: spacing.x8,
  },
  texts: { flex: 1, minWidth: 0, gap: spacing.x2 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: spacing.x4,
    borderRadius: 9,
    borderCurve: 'continuous',
    backgroundColor: colors.accentTint,
  },
}));
