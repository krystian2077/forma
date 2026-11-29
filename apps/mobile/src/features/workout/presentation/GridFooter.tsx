import { spacing } from '@forma/design';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { makeStyles, Text, Touchable, useAnnouncement } from '@/ui';

import { useWorkout, useWorkoutStore } from './WorkoutContext';

const UNDO_MS = 5000;
const HIT = { top: 12, bottom: 12, left: 4, right: 4 };

/** In the place of the removed row's controls, for five seconds (docs/09 §1). */
function UndoLine() {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useWorkoutStore();
  const canUndo = useWorkout((view) => view?.canUndo ?? false);
  useAnnouncement(canUndo ? t('workout.removed') : null);
  useEffect(() => {
    if (!canUndo) return;
    const timer = setTimeout(() => store.forgetUndo(), UNDO_MS);
    return () => clearTimeout(timer);
  }, [canUndo, store]);
  if (!canUndo) return null;
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.line}>
      <Text variant="callout" color="textSecondary">
        {t('workout.removed')}
      </Text>
      <Touchable accessibilityLabel={t('workout.undo')} hitSlop={HIT} onPress={() => store.undo()}>
        <Text variant="calloutStrong" color="accent">
          {t('workout.undo')}
        </Text>
      </Touchable>
    </Animated.View>
  );
}

function EditLine() {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useWorkoutStore();
  const removeEdited = () => {
    const editing = store.view()?.rows.find(({ state }) => state === 'editing');
    if (editing) store.remove(editing.slot);
  };
  return (
    <View style={styles.line}>
      <Touchable accessibilityLabel={t('workout.cancel')} hitSlop={HIT} onPress={store.stopEditing}>
        <Text variant="calloutStrong" color="textSecondary">
          {t('workout.cancel')}
        </Text>
      </Touchable>
      <Touchable accessibilityLabel={t('workout.remove')} hitSlop={HIT} onPress={removeEdited}>
        <Text variant="calloutStrong" color="danger">
          {t('workout.remove')}
        </Text>
      </Touchable>
    </View>
  );
}

function AddLine() {
  const { t } = useTranslation();
  const styles = useStyles();
  const store = useWorkoutStore();
  const nextName = useWorkout((view) => view?.nextName ?? null);
  return (
    <View style={styles.line}>
      <View style={styles.add}>
        <Touchable accessibilityLabel={t('workout.addSet')} hitSlop={HIT} onPress={store.addSet}>
          <Text variant="calloutStrong" color="accent">
            {`+ ${t('workout.set')}`}
          </Text>
        </Touchable>
        <Touchable
          accessibilityLabel={t('workout.addWarmup')}
          hitSlop={HIT}
          onPress={() => store.addWarmup()}
        >
          <Text variant="callout" color="textSecondary">
            {`+ ${t('workout.warmup')}`}
          </Text>
        </Touchable>
      </View>
      {nextName ? (
        <Text variant="callout" color="textTertiary" numberOfLines={1} style={styles.next}>
          {t('workout.next', { name: nextName })}
        </Text>
      ) : null}
    </View>
  );
}

export function GridFooter() {
  const isEditing = useWorkout((view) => view?.isEditing ?? false);
  const hasGrid = useWorkout((view) => view?.exercise.shape != null);
  if (!hasGrid) return null;
  return (
    <>
      <UndoLine />
      {isEditing ? <EditLine /> : <AddLine />}
    </>
  );
}

const useStyles = makeStyles(() => ({
  line: {
    marginTop: spacing.x12,
    paddingHorizontal: spacing.x4,
    minHeight: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.x16,
  },
  add: { flexDirection: 'row', gap: spacing.x16 },
  next: { flexShrink: 1 },
}));
