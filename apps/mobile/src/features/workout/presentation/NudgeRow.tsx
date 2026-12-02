import { radius, spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useSetting } from '@/features/settings';
import { makeStyles, Text, Touchable } from '@/ui';

import { canNudge } from '../domain/nudge';
import { useWorkout, useWorkoutStore } from './WorkoutContext';

/** "−" and "+" next to the keys: 2,5 kg or a repetition, for those who turned it on. */
export function NudgeRow() {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useWorkoutStore();
  const [isOn] = useSetting('training.nudge');
  const field = useWorkout((view) =>
    canNudge(view?.draft ?? null) ? view?.draft?.active.split('.')[1] : null,
  );
  if (!isOn || !field) return null;
  const step = field === 'kg' ? t('workout.nudge.kg') : t('workout.nudge.reps');
  const button = (by: 1 | -1) => (
    <Touchable
      accessibilityLabel={`${by > 0 ? '+' : '−'}${step}`}
      feedback="selection"
      onPress={() => store.kinds.nudge(by)}
      style={styles.button}
    >
      <Text variant="calloutStrong">{`${by > 0 ? '+' : '−'}${step}`}</Text>
    </Touchable>
  );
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
