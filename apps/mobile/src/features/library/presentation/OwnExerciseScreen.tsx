import { layout, radius, spacing } from '@forma/design';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MUSCLES, type Muscle } from '@/core/domain/Muscle';
import {
  BodyMap,
  Card,
  ChipRow,
  FormBar,
  ListGroup,
  ListRow,
  makeStyles,
  Segmented,
  Text,
  Toggle,
  Touchable,
  useTheme,
} from '@/ui';

import type { OwnExercise } from '../application/ownExercises';
import type { Exercise } from '../domain/Exercise';
import { touchMuscle, type MuscleChoice } from '../domain/muscleChoice';
import { useExerciseSearch } from './LibraryContext';
import { EQUIPMENT_KINDS, useEquipmentName } from './useEquipmentName';

const MAP_WIDTH = 84;
const LONGEST_NAME = 60;

interface MusclesProps {
  readonly choice: MuscleChoice;
  readonly onTouch: (muscle: Muscle) => void;
}

/** The names can be touched, the figure shows what they mean: a finger would miss a calf. */
function Muscles({ choice, onTouch }: MusclesProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const roleOf = (muscle: Muscle) => {
    if (choice.main.includes(muscle)) return 'main';
    return choice.helping.includes(muscle) ? 'helping' : 'none';
  };
  return (
    <Card style={styles.muscles}>
      <BodyMap width={MAP_WIDTH} main={choice.main} helping={choice.helping} />
      <View style={styles.names}>
        {MUSCLES.map((muscle) => {
          const role = roleOf(muscle);
          return (
            <Touchable
              key={muscle}
              accessibilityLabel={`${t(`muscle.${muscle}`)}, ${t(`library.role.${role}`)}`}
              feedback="selection"
              hitSlop={{ top: 5, bottom: 5 }}
              onPress={() => onTouch(muscle)}
              style={[
                styles.muscle,
                role === 'main' && styles.main,
                role === 'helping' && styles.helping,
              ]}
            >
              <Text variant="footnoteStrong" color={role === 'main' ? 'onAccent' : 'text'}>
                {t(`muscle.${muscle}`)}
              </Text>
            </Touchable>
          );
        })}
      </View>
    </Card>
  );
}

function Label({ text, detail }: { readonly text: string; readonly detail?: string }) {
  const styles = useStyles();
  return (
    <View style={styles.label}>
      <Text variant="footnoteStrong" color="textTertiary" isUppercase>
        {text}
      </Text>
      {detail ? (
        <Text variant="footnote" color="textTertiary">
          {detail}
        </Text>
      ) : null}
    </View>
  );
}

interface SimilarProps {
  readonly name: string;
  readonly onUse: (exercise: Exercise) => void;
}

function Similar({ name, onUse }: SimilarProps) {
  const { t } = useTranslation();
  const search = useExerciseSearch();
  const found = name.trim().length >= 3 ? search.find(name)[0] : undefined;
  if (!found) return null;
  return (
    <Touchable
      accessibilityLabel={`${t('library.similar', { name: found.namePl })}, ${t('library.use')}`}
      hitSlop={10}
      onPress={() => onUse(found)}
    >
      <Text variant="footnote" color="textSecondary">
        {`${t('library.similar', { name: found.namePl })} · `}
        <Text variant="footnoteStrong" color="accent">
          {t('library.use')}
        </Text>
      </Text>
    </Touchable>
  );
}

interface OwnExerciseScreenProps {
  readonly name: string;
  readonly onCancel: () => void;
  readonly onSave: (exercise: OwnExercise) => void;
  /** Something like it is in the library already. */
  readonly onUse: (exercise: Exercise) => void;
}

/** WlasneCwiczenie. Body weight, time and cardio join with their sets in Session 9. */
export function OwnExerciseScreen({ name, onCancel, onSave, onUse }: OwnExerciseScreenProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const equipmentName = useEquipmentName();
  const [draft, setDraft] = useState<OwnExercise>({
    name,
    equipment: 'machine',
    main: [],
    helping: [],
    isUnilateral: false,
    setType: 'weight_reps',
  });
  const change = (part: Partial<OwnExercise>) => setDraft({ ...draft, ...part });
  const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
  return (
    <View style={[styles.screen, { paddingTop: top + spacing.x4 }]}>
      <FormBar
        title={t('library.ownTitle')}
        cancel={t('workout.cancel')}
        save={t('plan.save')}
        canSave={draft.name.trim() !== '' && draft.main.length > 0}
        onCancel={onCancel}
        onSave={() => onSave(draft)}
      />
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: bottom + spacing.x34 }]}
      >
        <Label text={t('plan.name')} />
        <TextInput
          accessibilityLabel={t('plan.name')}
          autoCorrect={false}
          autoFocus={name === ''}
          keyboardAppearance={scheme}
          maxLength={LONGEST_NAME}
          placeholder={t('library.namePlaceholder')}
          placeholderTextColor={colors.textTertiary}
          returnKeyType="done"
          value={draft.name}
          onChangeText={(text) => change({ name: text })}
          style={styles.input}
        />
        <Similar name={draft.name} onUse={onUse} />
        <Label text={t('plan.kind')} />
        <Segmented
          accessibilityLabel={t('plan.kind')}
          value={draft.setType === 'reps_only' ? 'reps_only' : 'weight_reps'}
          onChange={(setType) => change({ setType })}
          options={[
            { value: 'weight_reps', label: t('plan.weightReps') },
            { value: 'reps_only', label: t('plan.repsOnly') },
          ]}
        />
        <Label text={t('history.muscles')} detail={t('library.musclesHint')} />
        <Muscles
          choice={draft}
          onTouch={(muscle) =>
            change(touchMuscle({ main: draft.main, helping: draft.helping }, muscle))
          }
        />
        <Label text={t('library.equipment')} />
        <ChipRow
          value={draft.equipment}
          onChange={(equipment) => change({ equipment })}
          options={EQUIPMENT_KINDS.map((value) => ({
            value,
            label: capitalized(equipmentName(value)),
          }))}
        />
        <ListGroup>
          <ListRow
            title={t('plan.unilateral')}
            control={
              <Toggle
                accessibilityLabel={t('plan.unilateral')}
                isOn={draft.isUnilateral}
                onChange={(isUnilateral) => change({ isUnilateral })}
              />
            }
          />
        </ListGroup>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: layout.screenMargin, paddingTop: spacing.x10, gap: spacing.x10 },
  label: {
    marginTop: spacing.x8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.x4,
  },
  input: {
    minHeight: 52,
    color: colors.text,
    fontSize: 17,
    fontWeight: '600',
    paddingHorizontal: spacing.x14,
    borderRadius: radius.field,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
  },
  muscles: { padding: spacing.x16, alignItems: 'center', gap: spacing.x14 },
  names: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x6, justifyContent: 'center' },
  muscle: {
    paddingHorizontal: spacing.x10,
    paddingVertical: spacing.x8,
    borderRadius: radius.segmentSmall,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
  },
  main: { backgroundColor: colors.accent },
  helping: { backgroundColor: colors.accentSoft },
}));
