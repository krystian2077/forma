import { spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';

import { makeStyles, Text } from '@/ui';

import { valuesText } from './useWorkoutTexts';
import { useWorkout, useWorkoutStore } from './WorkoutContext';

/** "Ostatnio: 45 × 12 · 45 × 11 · 42,5 × 10", for those who want it in view (docs/22 §5). */
export function LastResult({ isOn }: { readonly isOn: boolean }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useWorkoutStore();
  const exerciseId = useWorkout((view) => view?.exercise.exerciseId ?? null);
  if (!isOn || !exerciseId) return null;
  const sets = store.last.all(exerciseId);
  if (sets.length === 0) return null;
  return (
    <Text variant="footnote" color="textSecondary" numberOfLines={1} style={styles.line}>
      {t('workout.lastResult', { sets: sets.map(valuesText).join(' · ') })}
    </Text>
  );
}

const useStyles = makeStyles(() => ({ line: { marginTop: spacing.x6 } }));
