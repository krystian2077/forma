import { spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useEquipmentName, useExercise, useSubstitutes } from '@/features/library';
import {
  BodyMap,
  ExerciseThumb,
  IconSquare,
  ListGroup,
  ListRow,
  makeStyles,
  PrimaryButton,
  SecondaryButton,
  Sheet,
  Text,
  TextButton,
  useHaptics,
  type SymbolName,
} from '@/ui';

import { useWorkout, useWorkoutStore } from './WorkoutContext';

const MAP_WIDTH = 92;

const useExerciseId = () => useWorkout((view) => view?.exercise.exerciseId ?? '');
const useName = () => useWorkout((view) => view?.exercise.name ?? '');

interface Item {
  readonly label: string;
  readonly symbol: SymbolName;
  readonly onPress: () => void;
  readonly leadsOn?: boolean;
}

/** "…" next to the name of the exercise. */
export function MenuSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const store = useWorkoutStore();
  const name = useName();
  const exercise = useWorkout((view) => view?.exercise ?? null);
  const substitutes = useSubstitutes(useExerciseId());
  if (!exercise) return null;
  const close = (work: () => void) => () => {
    router.back();
    work();
  };
  const last = exercise.saved.at(-1);
  const items: Item[] = [
    exercise.isSkipped
      ? {
          label: t('workout.unskip'),
          symbol: 'arrow.uturn.left',
          onPress: close(() => store.unskip()),
        }
      : { label: t('workout.skip'), symbol: 'forward.end', onPress: close(() => store.skip()) },
  ];
  if (exercise.saved.length === 0 && substitutes.length > 0)
    items.push({
      label: t('workout.swap'),
      symbol: 'arrow.triangle.swap',
      leadsOn: true,
      onPress: () => router.replace('/workout/swap'),
    });
  if (last)
    items.push({
      label: t('workout.removeLast'),
      symbol: 'trash',
      onPress: close(() => store.remove(last)),
    });
  return (
    <Sheet title={name} closeLabel={t('close')} onClose={() => router.back()}>
      <ListGroup>
        {items.map(({ label, symbol, onPress, leadsOn = false }) => (
          <ListRow
            key={label}
            title={label}
            icon={<IconSquare symbol={symbol} tone="neutral" />}
            onPress={onPress}
            isAction={!leadsOn}
          />
        ))}
      </ListGroup>
    </Sheet>
  );
}

export function SwapSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const store = useWorkoutStore();
  const haptics = useHaptics();
  const substitutes = useSubstitutes(useExerciseId());
  const equipmentName = useEquipmentName();
  const swap = (id: string) => {
    if (store.swap(id)) haptics.selection();
    router.back();
  };
  return (
    <Sheet title={t('workout.swap')} closeLabel={t('close')} onClose={() => router.back()}>
      <ListGroup>
        {substitutes.map((exercise) => (
          <ListRow
            key={exercise.id}
            title={exercise.shortName}
            subtitle={equipmentName(exercise.equipmentDetail ?? exercise.equipment)}
            icon={
              <ExerciseThumb main={exercise.primaryMuscles} helping={exercise.secondaryMuscles} />
            }
            onPress={() => swap(exercise.id)}
            isAction
          />
        ))}
      </ListGroup>
    </Sheet>
  );
}

export function TechniqueSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const name = useName();
  const exercise = useExercise(useExerciseId());
  return (
    <Sheet title={name} closeLabel={t('close')} onClose={() => router.back()}>
      {exercise ? (
        <View style={styles.technique}>
          <View style={styles.map}>
            <BodyMap
              width={MAP_WIDTH}
              main={exercise.primaryMuscles}
              helping={exercise.secondaryMuscles}
            />
          </View>
          <Text variant="paragraph">{exercise.technique.start}</Text>
          {exercise.technique.steps.map((step, index) => (
            <Text key={index} variant="paragraph">
              {`${index + 1}. ${step}`}
            </Text>
          ))}
          <Text variant="subheadStrong" accessibilityRole="header">
            {t('workout.mistakes')}
          </Text>
          {exercise.technique.mistakes.map((mistake, index) => (
            <Text key={index} variant="paragraph" color="textSecondary">
              {`· ${mistake}`}
            </Text>
          ))}
        </View>
      ) : (
        <Text variant="paragraph" color="textSecondary">
          {t('workout.noTechnique')}
        </Text>
      )}
    </Sheet>
  );
}

/** Throwing away cannot be undone, so it is asked once more. */
export function DiscardSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const store = useWorkoutStore();
  const discard = () => {
    router.back();
    store.discard();
  };
  return (
    <Sheet title={t('workout.discardTitle')} closeLabel={t('close')} onClose={() => router.back()}>
      <Text variant="paragraph" color="textSecondary" style={styles.note}>
        {t('workout.discardNote')}
      </Text>
      <TextButton label={t('workout.discard')} isDestructive onPress={discard} />
      <SecondaryButton label={t('workout.keep')} onPress={() => router.back()} />
    </Sheet>
  );
}

/** A sheet, not an alert (docs/05). */
export function FinishSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const store = useWorkoutStore();
  const haptics = useHaptics();
  const isEmpty = useWorkout((view) => view?.isEmpty ?? true);
  const finish = () => {
    // The screen below sees that the workout ended and shows the summary in its place. After an
    // empty workout there is nothing to show, and it leads back to the main screen by itself.
    if (store.finish() !== 'finished') return;
    haptics.workoutEnd();
    router.back();
  };
  return (
    <Sheet title={t('workout.finishTitle')} closeLabel={t('close')} onClose={() => router.back()}>
      <Text variant="paragraph" color="textSecondary" style={styles.note}>
        {t(isEmpty ? 'workout.finishEmpty' : 'workout.finishNote')}
      </Text>
      <PrimaryButton label={t('workout.finish')} onPress={finish} />
      <SecondaryButton label={t('workout.goOn')} onPress={() => router.back()} />
    </Sheet>
  );
}

const useStyles = makeStyles(() => ({
  technique: { gap: spacing.x12 },
  map: { alignItems: 'center' },
  note: { marginBottom: spacing.x8 },
}));
