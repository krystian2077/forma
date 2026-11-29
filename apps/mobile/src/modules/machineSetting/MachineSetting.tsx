import { radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput } from 'react-native';

import { useExercise, useMachineNote } from '@/features/library';
import { useWorkout } from '@/features/workout';
import { makeStyles, PrimaryButton, Sheet, Symbol, Text, Touchable, useTheme } from '@/ui';

const ICON = 13;
const MAX_LENGTH = 80;
const HIT = { top: 12, bottom: 12 };

/** Something to adjust before sitting down; a barbell has no seat. */
const ADJUSTABLE = ['machine', 'cable', 'smith'];

const useExerciseId = () => useWorkout((view) => view?.exercise.exerciseId ?? '');

/** "Siedzisko 4 · wałki na 2" under the name of the exercise. */
export function MachineSettingLine() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const id = useExerciseId();
  const [note] = useMachineNote(id);
  const equipment = useExercise(id)?.equipment ?? '';
  if (!note && !ADJUSTABLE.includes(equipment)) return null;
  const label = note || t('workout.machine.add');
  return (
    <Touchable
      accessibilityLabel={label}
      accessibilityHint={t('workout.machine.hint')}
      hitSlop={HIT}
      onPress={() => router.push('/workout/machine')}
      style={styles.line}
    >
      <Symbol name="slider.horizontal.3" size={ICON} color={note ? 'accent' : 'textTertiary'} />
      <Text variant="footnoteStrong" color={note ? 'accent' : 'textTertiary'}>
        {label}
      </Text>
    </Touchable>
  );
}

export function MachineSettingSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const [note, setNote] = useMachineNote(useExerciseId());
  const [text, setText] = useState(note);
  const save = () => {
    if (text.trim() !== note) setNote(text);
    router.back();
  };
  return (
    <Sheet title={t('workout.machine.title')} closeLabel={t('close')} onClose={() => router.back()}>
      <TextInput
        accessibilityLabel={t('workout.machine.title')}
        autoFocus
        keyboardAppearance={scheme}
        maxLength={MAX_LENGTH}
        placeholder={t('workout.machine.placeholder')}
        placeholderTextColor={colors.textTertiary}
        returnKeyType="done"
        value={text}
        onChangeText={setText}
        onSubmitEditing={save}
        style={styles.input}
      />
      <PrimaryButton label={t('workout.machine.save')} onPress={save} />
    </Sheet>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.x6 },
  input: {
    color: colors.text,
    backgroundColor: colors.fill1,
    borderRadius: radius.field,
    borderCurve: 'continuous',
    padding: spacing.x16,
    fontSize: 17,
  },
}));
