import { spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  useEquipmentName,
  useExerciseSearch,
  useSubstitutes,
  type Exercise,
} from '@/features/library';
import { usePlanStore } from '@/features/plan';
import {
  CheckCircle,
  ExerciseThumb,
  ListGroup,
  makeStyles,
  PrimaryButton,
  SearchField,
  Segmented,
  Sheet,
  Text,
  Touchable,
  useHaptics,
} from '@/ui';

import { useWorkout, useWorkoutStore } from './WorkoutContext';

const SHOWN = 3;
const FOUND = 12;

interface ChoiceProps {
  readonly exercises: readonly Exercise[];
  readonly chosen: string | null;
  readonly onChoose: (id: string) => void;
}

function Choices({ exercises, chosen, onChoose }: ChoiceProps) {
  const styles = useStyles();
  const equipmentName = useEquipmentName();
  if (exercises.length === 0) return null;
  return (
    <ListGroup>
      {exercises.map((exercise) => {
        const equipment = equipmentName(exercise.equipmentDetail ?? exercise.equipment);
        return (
          <Touchable
            key={exercise.id}
            accessibilityRole="radio"
            accessibilityLabel={[exercise.shortName, equipment].filter(Boolean).join(', ')}
            accessibilityState={{ checked: exercise.id === chosen }}
            feedback="selection"
            scale="card"
            onPress={() => onChoose(exercise.id)}
            style={styles.row}
          >
            <ExerciseThumb main={exercise.primaryMuscles} helping={exercise.secondaryMuscles} />
            <View style={styles.texts}>
              <Text variant="bodyRowStrong">{exercise.shortName}</Text>
              <Text variant="footnote" color="textSecondary">
                {equipment}
              </Text>
            </View>
            <CheckCircle isChecked={exercise.id === chosen} />
          </Touchable>
        );
      })}
    </ListGroup>
  );
}

/** What fits first; anything else by its name. Never the exercise that is being swapped. */
function useChoices(text: string, exerciseId: string): readonly Exercise[] {
  const substitutes = useSubstitutes(exerciseId);
  const search = useExerciseSearch();
  if (text.trim() === '') return substitutes.slice(0, SHOWN);
  return search
    .find(text)
    .filter(({ id }) => id !== exerciseId)
    .slice(0, FOUND);
}

type Span = 'today' | 'always';

interface SpanPickerProps {
  readonly span: Span;
  readonly onChange: (span: Span) => void;
}

function SpanPicker({ span, onChange }: SpanPickerProps) {
  const { t } = useTranslation();
  return (
    <Segmented
      accessibilityLabel={t('workout.swapSpan')}
      value={span}
      onChange={onChange}
      options={[
        { value: 'today', label: t('workout.swapToday') },
        { value: 'always', label: t('workout.swapAlways') },
      ]}
    />
  );
}

/** ZamienCwiczenie: only today, or in the plan as well. */
export function SwapSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const store = useWorkoutStore();
  const plan = usePlanStore();
  const haptics = useHaptics();
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [span, setSpan] = useState<Span>('today');
  const planItemId = useWorkout((view) => view?.exercise.planItemId ?? null);
  const exerciseId = useWorkout((view) => view?.exercise.exerciseId ?? '');
  const name = useWorkout((view) => view?.exercise.name ?? '');
  const choices = useChoices(text, exerciseId);
  const chosen = choices.find(({ id }) => id === picked) ?? choices[0];

  const swap = () => {
    if (!chosen || !store.swap(chosen.id)) return;
    if (span === 'always' && planItemId) plan.replace(planItemId, chosen.id);
    haptics.selection();
    router.back();
  };
  return (
    <Sheet
      title={t('workout.swapNamed', { name })}
      closeLabel={t('close')}
      onClose={() => router.back()}
    >
      <Text variant="subhead" color="textSecondary">
        {t('workout.swapNote')}
      </Text>
      <Choices exercises={choices} chosen={chosen?.id ?? null} onChoose={setPicked} />
      <SearchField
        placeholder={t('workout.swapSearch')}
        clearLabel={t('library.clear')}
        value={text}
        onChange={setText}
      />
      {planItemId ? <SpanPicker span={span} onChange={setSpan} /> : null}
      <PrimaryButton
        label={t('workout.swapDo')}
        isDisabled={chosen === undefined}
        isQuiet
        onPress={swap}
      />
    </Sheet>
  );
}

const useStyles = makeStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x12,
    paddingHorizontal: spacing.x14,
    paddingVertical: spacing.x10,
  },
  texts: { flex: 1, gap: spacing.x2 },
}));
