import { layout, radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput } from 'react-native';

import { useEquipmentName, useExerciseSearch } from '@/features/library';
import {
  ExerciseThumb,
  ListGroup,
  ListRow,
  makeStyles,
  SecondaryButton,
  Sheet,
  Text,
  TextButton,
  useTheme,
} from '@/ui';

import { useCorrectionStore } from './CorrectionContext';

const SHOWN = 30;

/** The whole library joins in Session 7; until then a search is enough to find an exercise. */
export function AddExerciseSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const store = useCorrectionStore();
  const search = useExerciseSearch();
  const equipmentName = useEquipmentName();
  const [text, setText] = useState('');
  const found = useMemo(() => search.find(text).slice(0, SHOWN), [search, text]);
  const choose = (id: string) => {
    store.addExercise(id);
    router.back();
  };
  return (
    <Sheet
      title={t('correction.addExercise')}
      closeLabel={t('close')}
      onClose={() => router.back()}
    >
      <TextInput
        accessibilityLabel={t('correction.search')}
        autoCorrect={false}
        keyboardAppearance={scheme}
        placeholder={t('correction.search')}
        placeholderTextColor={colors.textTertiary}
        value={text}
        onChangeText={setText}
        style={styles.input}
      />
      {found.length > 0 ? (
        <ListGroup>
          {found.map((exercise) => (
            <ListRow
              key={exercise.id}
              title={exercise.shortName}
              subtitle={equipmentName(exercise.equipmentDetail ?? exercise.equipment)}
              icon={
                <ExerciseThumb main={exercise.primaryMuscles} helping={exercise.secondaryMuscles} />
              }
              onPress={() => choose(exercise.id)}
              isAction
            />
          ))}
        </ListGroup>
      ) : (
        <Text variant="subhead" color="textSecondary" align="center" style={styles.none}>
          {t('correction.nothingFound')}
        </Text>
      )}
    </Sheet>
  );
}

/** Throwing a workout away cannot be undone, so it is asked once more. */
export function RemoveWorkoutSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const store = useCorrectionStore();
  const remove = () => {
    store.remove();
    router.dismissTo('/history');
  };
  return (
    <Sheet title={t('workout.discardTitle')} closeLabel={t('close')} onClose={() => router.back()}>
      <Text variant="paragraph" color="textSecondary" style={styles.note}>
        {t('correction.removeNote')}
      </Text>
      <TextButton label={t('workout.discard')} isDestructive onPress={remove} />
      <SecondaryButton label={t('workout.keep')} onPress={() => router.back()} />
    </Sheet>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  input: {
    color: colors.text,
    backgroundColor: colors.fill1,
    borderRadius: radius.field,
    borderCurve: 'continuous',
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.x16,
    fontSize: 17,
  },
  none: { marginTop: spacing.x20 },
  note: { marginBottom: spacing.x8 },
}));
