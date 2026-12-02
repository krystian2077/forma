import { spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { RESERVES, type Reserve } from '@/core/domain/Reserve';
import { useSetting } from '@/features/settings';
import { Chip, makeStyles, Text } from '@/ui';

import { lastWorkingOf } from './lastWorkingOf';
import { useWorkout, useWorkoutStore } from './WorkoutContext';

/**
 * Asked after a saved set, never in the place of "Jak ostatnio": a second tap there would land on
 * it (docs/22 §11). Optional, for those who turned it on.
 */
export function ReserveRow() {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useWorkoutStore();
  const [isOn] = useSetting('training.reserve');
  const last = useWorkout(lastWorkingOf);
  if (!isOn || !last) return null;
  const [label, given] = last.split(':');
  const chosen = given === '' ? null : Number(given);
  return (
    <View style={styles.row}>
      <Text variant="footnote" color="textSecondary" style={styles.title}>
        {t('workout.reserve.after', { number: label })}
      </Text>
      <View
        style={styles.chips}
        accessibilityRole="radiogroup"
        accessibilityLabel={t('workout.reserve.after', { number: label })}
      >
        {RESERVES.map((reserve: Reserve) => (
          <Chip
            key={reserve}
            label={reserve === 4 ? '4+' : String(reserve)}
            accessibilityLabel={t('workout.reserve.label', {
              value: reserve === 4 ? '4+' : reserve,
            })}
            isSelected={chosen === reserve}
            onPress={() => store.rate(reserve)}
          />
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: { marginTop: spacing.x12, paddingHorizontal: spacing.x4, gap: spacing.x6 },
  title: { flexShrink: 1 },
  chips: { flexDirection: 'row', gap: spacing.x6 },
}));
