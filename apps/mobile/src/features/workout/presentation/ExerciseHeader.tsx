import { spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Slot } from '@/composition/modules';
import { useEquipmentName } from '@/features/library';
import { formatClockShort, formatRange } from '@/platform/format/format';
import { CircleButton, makeStyles, Text } from '@/ui';

import type { WorkoutExercise } from '../application/workout';
import { ExerciseTrend } from './ExerciseTrend';
import { useWorkout } from './WorkoutContext';

const NBSP = ' ';

const capitalized = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** "3 × 8–12", "3 × 1:00", or only the time of one long set. */
function planText({ reps, seconds, plannedSets }: WorkoutExercise): string {
  const each = reps
    ? formatRange(reps[0], reps[1])
    : seconds === null
      ? ''
      : formatClockShort(seconds);
  if (!each || (plannedSets === 1 && !reps)) return each;
  return `${plannedSets}${NBSP}×${NBSP}${each}`;
}

export function ExerciseHeader() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const equipmentName = useEquipmentName();
  const exercise = useWorkout((view) => view?.exercise ?? null);
  const index = useWorkout((view) => view?.index ?? 0);
  const count = useWorkout((view) => view?.count ?? 0);
  const superset = useWorkout((view) => view?.superset ?? null);
  if (!exercise) return null;
  const { equipment, name, shape } = exercise;
  const plan = planText(exercise);
  const kind = capitalized(equipmentName(equipment));
  return (
    <View style={styles.header}>
      <View style={styles.texts}>
        <Text variant="footnoteStrong" color="textSecondary">
          {superset
            ? t('workout.superset.round', {
                mark: superset.mark,
                round: superset.round,
                rounds: superset.rounds,
              })
            : t('workout.exerciseOf', { number: index + 1, count })}
        </Text>
        <Text variant="title1" accessibilityRole="header">
          {name}
        </Text>
        <View style={styles.details}>
          {kind ? (
            <Text variant="subhead" color="textSecondary">
              {plan ? `${kind} ·` : kind}
            </Text>
          ) : null}
          {plan ? (
            <Text variant="subhead" color="textSecondary" style={styles.plan}>
              {plan}
            </Text>
          ) : null}
          {exercise.loadBasis ? (
            <Text variant="footnote" color="textTertiary">
              {t(`workout.loadBasis.${exercise.loadBasis}`)}
            </Text>
          ) : null}
          {shape?.isUnilateral ? (
            <View style={styles.badge}>
              <Text
                variant="captionStrong"
                color="accent"
                accessibilityLabel={t('workout.spoken.unilateral')}
              >
                {t('workout.grid.unilateral')}
              </Text>
            </View>
          ) : null}
        </View>
        <Slot name="workout.belowHeader" />
        <ExerciseTrend />
      </View>
      <View style={styles.buttons}>
        <CircleButton
          symbol="info.circle"
          accessibilityLabel={t('workout.technique')}
          onPress={() => router.push('/workout/technique')}
        />
        <CircleButton
          symbol="ellipsis"
          accessibilityLabel={t('workout.more')}
          onPress={() => router.push('/workout/menu')}
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  header: {
    marginTop: spacing.x6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.x8,
  },
  texts: { flex: 1, gap: spacing.x4 },
  details: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.x8 },
  // Closer than the badge: both texts are one sentence.
  plan: { marginLeft: -spacing.x4 },
  badge: {
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: spacing.x8,
    borderCurve: 'continuous',
    paddingHorizontal: 7,
    paddingVertical: spacing.x2,
  },
  buttons: { marginTop: spacing.x18, flexDirection: 'row', gap: spacing.x8 },
}));
