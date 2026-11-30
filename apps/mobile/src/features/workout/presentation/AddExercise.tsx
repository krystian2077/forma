import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useEquipmentName, useExerciseSearch } from '@/features/library';
import { ExerciseThumb, ListGroup, ListRow, SearchField, Sheet, Text, useHaptics } from '@/ui';

import { useWorkoutStore } from './WorkoutContext';

const SHOWN = 30;

/** One more exercise while the workout is running. The plan does not change. */
export function AddToWorkoutSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const haptics = useHaptics();
  const store = useWorkoutStore();
  const search = useExerciseSearch();
  const equipmentName = useEquipmentName();
  const [text, setText] = useState('');
  const found = useMemo(() => search.find(text).slice(0, SHOWN), [search, text]);
  const choose = (id: string) => {
    if (store.append(id)) haptics.selection();
    router.back();
  };
  return (
    <Sheet title={t('workout.addExercise')} closeLabel={t('close')} onClose={() => router.back()}>
      <SearchField
        placeholder={t('workout.swapSearch')}
        clearLabel={t('library.clear')}
        value={text}
        onChange={setText}
      />
      {found.length > 0 ? (
        <ListGroup>
          {found.map(({ id, shortName, equipment, equipmentDetail, ...muscles }) => (
            <ListRow
              key={id}
              title={shortName}
              subtitle={equipmentName(equipmentDetail ?? equipment)}
              icon={
                <ExerciseThumb main={muscles.primaryMuscles} helping={muscles.secondaryMuscles} />
              }
              isAction
              onPress={() => choose(id)}
            />
          ))}
        </ListGroup>
      ) : (
        <Text variant="subhead" color="textSecondary" align="center">
          {t('correction.nothingFound')}
        </Text>
      )}
    </Sheet>
  );
}
