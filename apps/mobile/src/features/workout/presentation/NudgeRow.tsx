import { radius, spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useSetting } from '@/features/settings';
import { formatNumber } from '@/platform/format/format';
import { makeStyles, Text, Touchable } from '@/ui';

import { canNudge, nudgeGrams } from '../domain/nudge';
import { useWorkout, useWorkoutStore } from './WorkoutContext';

const GRAMS = 1000;

/** "−" and "+" next to the keys: a step of the equipment or a repetition, for those who turned it on. */
export function NudgeRow() {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useWorkoutStore();
  const [isOn] = useSetting('training.nudge');
  // A string, so that the row renders again only when what it shows changes.
  const steps = useWorkout((view) => {
    const draft = view?.draft ?? null;
    if (!view || !draft || !canNudge(draft)) return null;
    const gear = view.exercise.gear;
    return [nudgeGrams(draft, -1, gear), nudgeGrams(draft, 1, gear)].join(' ');
  });
  if (!isOn || steps === null) return null;
  const [down = '', up = ''] = steps.split(' ');
  const stepOf = (grams: string) =>
    grams === ''
      ? t('workout.nudge.reps')
      : t('workout.nudge.kg', { kg: formatNumber(Number(grams) / GRAMS) });
  const button = (by: 1 | -1) => {
    const label = `${by > 0 ? '+' : '−'}${stepOf(by > 0 ? up : down)}`;
    return (
      <Touchable
        accessibilityLabel={label}
        feedback="selection"
        onPress={() => store.kinds.nudge(by)}
        style={styles.button}
      >
        <Text variant="calloutStrong">{label}</Text>
      </Touchable>
    );
  };
  return (
    <View style={styles.row}>
      {button(-1)}
      {button(1)}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: { flexDirection: 'row', gap: spacing.x10 },
  button: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.cardSmall,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
  },
}));
