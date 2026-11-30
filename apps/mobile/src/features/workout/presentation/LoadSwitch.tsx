import { spacing } from '@forma/design';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { makeStyles, Segmented, Text } from '@/ui';

import type { Load } from '../domain/setDraft';
import { useWorkout, useWorkoutStore } from './WorkoutContext';

const LOADS: readonly Load[] = ['none', 'added', 'band'];

/** SeriaMasaCiala: the body weight alone, with something more, or with a band that helps. */
export function LoadSwitch() {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useWorkoutStore();
  const load = useWorkout((view) => view?.exercise.shape?.load ?? null);
  if (load === null) return null;
  return (
    <View style={styles.switch}>
      <Segmented<Load>
        accessibilityLabel={t('workout.load.title')}
        value={load}
        onChange={store.kinds.setLoad}
        options={LOADS.map((value) => ({ value, label: t(`workout.load.${value}`) }))}
      />
      {load === 'added' ? (
        <Text variant="caption" color="textTertiary">
          {t('workout.load.note')}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  switch: { marginTop: spacing.x10, gap: spacing.x6 },
}));
