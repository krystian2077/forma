import { duration, radius, size, spacing } from '@forma/design';
import { memo, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Slot } from '@/composition/modules';
import { Card, makeStyles, PrimaryButton, Symbol, Text, useHaptics } from '@/ui';

import type { Key } from '../domain/setDraft';
import { useWorkout, useWorkoutStore } from './WorkoutContext';

const DIGITS: readonly Key[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const ERASE_ICON = 22;
/** Later than the screen goes on by itself. */
const HIDE_AFTER_MS = 800;

interface KeyButtonProps {
  readonly label: string;
  readonly onTouch: () => void;
  readonly onHold?: () => void;
  readonly isPlain?: boolean;
  readonly children: ReactNode;
}

/** Answers when the finger lands, not when it leaves: that is what makes it feel instant. */
const KeyButton = memo(function KeyButton(props: KeyButtonProps) {
  const { label, onTouch, onHold, isPlain = false, children } = props;
  const styles = useStyles();
  const light = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ opacity: light.get() }));
  return (
    <Pressable
      accessibilityRole="keyboardkey"
      accessibilityLabel={label}
      onAccessibilityTap={onTouch}
      onLongPress={onHold}
      onPressIn={() => {
        light.set(1);
        onTouch();
      }}
      onPressOut={() => light.set(withTiming(0, { duration: duration.key }))}
      style={[styles.key, !isPlain && styles.filled]}
    >
      <Animated.View pointerEvents="none" style={[styles.light, style]} />
      {children}
    </Pressable>
  );
});

function Digit({ digit }: { readonly digit: Key }) {
  const { t } = useTranslation();
  const store = useWorkoutStore();
  const haptics = useHaptics();
  const isComma = digit === ',';
  const touch = () => {
    if (store.press(digit)) haptics.selection();
    else haptics.error();
  };
  return (
    <KeyButton label={isComma ? t('workout.comma') : digit} onTouch={touch} isPlain={isComma}>
      <Text variant="keypad">{digit}</Text>
    </KeyButton>
  );
}

function Erase() {
  const { t } = useTranslation();
  const store = useWorkoutStore();
  const haptics = useHaptics();
  const touch = () => {
    store.backspace();
    haptics.selection();
  };
  return (
    <KeyButton label={t('workout.erase')} onTouch={touch} onHold={store.clear} isPlain>
      <Symbol name="delete.left" size={ERASE_ICON} color="textOnCardDim" />
    </KeyButton>
  );
}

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
  };
  return (
    <PrimaryButton
      label={isDone ? onward : labels[step]}
      isDisabled={!isDone && step === 'wait'}
      isQuiet
      height={size.workoutButton}
      onPress={onPrimary}
    />
  );
}

/** Digits stay mounted and never read the workout, so typing does not draw them again. */
const Digits = memo(function Digits() {
  const styles = useStyles();
  return (
    <View style={styles.keys}>
      {DIGITS.map((digit) => (
        <Digit key={digit} digit={digit} />
      ))}
      <Digit digit="," />
      <Digit digit="0" />
      <Erase />
    </View>
  );
});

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
  return !isDone || hiddenFor !== exercise;
}

export function Keypad({ onPrimary }: KeypadProps) {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  const hasKeys = useHasKeys();
  return (
    <Card style={[styles.sheet, { paddingBottom: Math.max(bottom, spacing.x20) }]}>
      <Slot name="workout.keypadShortcut" />
      <MainButton onPrimary={onPrimary} />
      {hasKeys ? <Digits /> : null}
    </Card>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  sheet: {
    borderRadius: 0,
    borderTopLeftRadius: radius.keypadSheet,
    borderTopRightRadius: radius.keypadSheet,
    paddingHorizontal: spacing.x16,
    paddingTop: spacing.x10,
    gap: spacing.x10,
  },
  keys: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x8 },
  key: {
    // Three in a row, whatever the width: the basis leaves room for two gaps.
    flexGrow: 1,
    flexBasis: '30%',
    minHeight: size.key,
    borderRadius: radius.field,
    borderCurve: 'continuous',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: { backgroundColor: colors.fill1 },
  light: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.keyPressed,
  },
}));
