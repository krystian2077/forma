import { radius, size, spacing } from '@forma/design';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Slot, useContributions } from '@/composition/modules';
import { Card, makeStyles, PrimaryButton } from '@/ui';

import type { Key } from '../domain/setDraft';
import { canTime } from './canTime';
import { NudgeRow } from './NudgeRow';
import { NumberKeys } from './NumberKeys';
import { useWorkout, useWorkoutStore } from './WorkoutContext';

/** Later than the screen goes on by itself. */
const HIDE_AFTER_MS = 800;

interface KeypadProps {
  readonly onPrimary: () => void;
}

function MainButton({ onPrimary }: KeypadProps) {
  const { t } = useTranslation();
  const step = useWorkout((view) => view?.step.kind ?? 'wait');
  const isEditing = useWorkout((view) => view?.isEditing ?? false);
  const save = isEditing ? t('workout.saveChanges') : t('workout.save');
  const isDone = useWorkout((view) => view?.draft === null);
  const nextName = useWorkout((view) => view?.nextName ?? null);
  const onward = nextName ? t('workout.next', { name: nextName }) : t('workout.finish');
  const labels = {
    wait: save,
    save,
    reps: t('workout.nextReps'),
    weight: t('workout.nextWeight'),
    right: t('workout.nextRight'),
    time: t('workout.nextTime'),
    distance: t('workout.nextDistance'),
  };
  const isTiming = useWorkout((view) => view?.timing != null);
  const begins = useWorkout(canTime);
  const timed = isTiming ? t('workout.timed.stop') : begins ? t('workout.timed.start') : null;
  return (
    <PrimaryButton
      label={isDone ? onward : (timed ?? labels[step])}
      isDisabled={!isDone && timed === null && step === 'wait'}
      isQuiet
      height={size.workoutButton}
      onPress={onPrimary}
    />
  );
}

function Digits() {
  const store = useWorkoutStore();
  const press = useCallback((key: Key) => store.press(key), [store]);
  return <NumberKeys onKey={press} onErase={store.backspace} onClear={store.clear} />;
}

/** Nothing to type into: the keys leave, but not for the moment before the next exercise. */
function useHasKeys(): boolean {
  const isDone = useWorkout((view) => view?.draft === null);
  const exercise = useWorkout((view) => view?.exercise.id ?? '');
  const [hiddenFor, setHiddenFor] = useState('');
  useEffect(() => {
    if (!isDone) return;
    const timer = setTimeout(() => setHiddenFor(exercise), HIDE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [isDone, exercise]);
  const isTiming = useWorkout((view) => view?.timing != null);
  return !isTiming && (!isDone || hiddenFor !== exercise);
}

/** "Jak seria" and the microphone side by side; one alone keeps its old place. */
function Shortcuts() {
  const styles = useStyles();
  const count = useContributions('workout.keypadShortcut');
  if (count < 2) return <Slot name="workout.keypadShortcut" />;
  return (
    <View style={styles.shortcuts}>
      <Slot name="workout.keypadShortcut" />
    </View>
  );
}

export function Keypad({ onPrimary }: KeypadProps) {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  const hasKeys = useHasKeys();
  return (
    <Card style={[styles.sheet, { paddingBottom: Math.max(bottom, spacing.x20) }]}>
      <Shortcuts />
      <NudgeRow />
      {hasKeys ? <Digits /> : null}
      {/* Last, so that it stays in its place when the keys come and go. */}
      <MainButton onPrimary={onPrimary} />
    </Card>
  );
}

const useStyles = makeStyles(() => ({
  sheet: {
    borderRadius: 0,
    borderTopLeftRadius: radius.keypadSheet,
    borderTopRightRadius: radius.keypadSheet,
    paddingHorizontal: spacing.x16,
    paddingTop: spacing.x10,
    gap: spacing.x10,
  },
  shortcuts: { flexDirection: 'row', gap: spacing.x8 },
}));
