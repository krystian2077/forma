import { layout, radius, spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IsoWeekday } from '@/core/domain/LocalDate';
import { useHistory, type HistoryRepository } from '@/features/history';
import { useModule } from '@/composition/modules';
import { useEquipmentName } from '@/features/library';
import {
  Card,
  FormBar,
  makeStyles,
  ReorderList,
  SecondaryButton,
  SectionHeader,
  Text,
  TextButton,
  Touchable,
  useHaptics,
  useTheme,
} from '@/ui';

import type { DayEditor } from '../application/DayEditor';
import type { PlanDay } from '../domain/planDay';
import { labelIn } from '../domain/superset';
import { useDayEditor, useEditedDay, usePlanExercises } from './PlanContext';
import { usePlanTexts } from './usePlanTexts';

const WEEKDAYS: readonly IsoWeekday[] = [1, 2, 3, 4, 5, 6, 7];
const LONGEST_NAME = 40;

function Name({ day }: { readonly day: PlanDay }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const editor = useDayEditor();
  return (
    <Card cornerRadius={radius.cardSmall} style={styles.name}>
      <Text variant="captionStrong" color="textSecondary" isUppercase>
        {t('plan.name')}
      </Text>
      <TextInput
        accessibilityLabel={t('plan.name')}
        autoCorrect={false}
        autoFocus={editor.isNew() && day.name === ''}
        keyboardAppearance={scheme}
        maxLength={LONGEST_NAME}
        placeholder={t('plan.namePlaceholder')}
        placeholderTextColor={colors.textTertiary}
        returnKeyType="done"
        value={day.name}
        onChangeText={editor.rename}
        style={styles.input}
      />
    </Card>
  );
}

function Weekdays({ day }: { readonly day: PlanDay }) {
  const styles = useStyles();
  const editor = useDayEditor();
  const { weekdayShort, weekdayLong } = usePlanTexts();
  return (
    <View style={styles.weekdays}>
      {WEEKDAYS.map((weekday) => {
        const isOn = day.weekdays.includes(weekday);
        return (
          <Touchable
            key={weekday}
            accessibilityLabel={weekdayLong(weekday)}
            accessibilityState={{ selected: isOn }}
            feedback="selection"
            hitSlop={{ top: 6, bottom: 6 }}
            onPress={() => editor.toggle(weekday)}
            style={[styles.weekday, isOn && styles.weekdayOn]}
          >
            <Text
              variant="calloutStrong"
              color={isOn ? 'onAccent' : 'textOnCardDim'}
              maxFontSizeMultiplier={1.2}
            >
              {weekdayShort(weekday)}
            </Text>
          </Touchable>
        );
      })}
    </View>
  );
}

function Exercises({ day }: { readonly day: PlanDay }) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const editor = useDayEditor();
  const exercises = usePlanExercises();
  const equipmentName = useEquipmentName();
  const { item: itemText } = usePlanTexts();
  const { isEnabled: hasSupersets } = useModule('supersets');
  const rows = day.items.map((item) => {
    const exercise = exercises.find(item.exerciseId);
    return {
      id: item.id,
      title: exercise?.name ?? t('plan.unknown'),
      subtitle: [
        hasSupersets ? labelIn(day, item.id) : null,
        itemText(item, exercise, equipmentName(exercise?.equipment ?? '')),
      ]
        .filter(Boolean)
        .join(' · '),
      control: null,
      onPress: () => router.push({ pathname: '/plan/item', params: { id: item.id } }),
    };
  });
  return (
    <View style={styles.exercises}>
      <SectionHeader
        title={t('plan.exercises')}
        {...(rows.length > 1 ? { detail: t('plan.dragToOrder') } : {})}
      />
      {rows.length > 0 ? (
        <ReorderList
          items={rows}
          labels={{ handle: t('reorder.handle'), up: t('reorder.up'), down: t('reorder.down') }}
          onMove={editor.move}
        />
      ) : null}
      <View style={styles.buttons}>
        <SecondaryButton
          label={t('plan.exercise')}
          symbol="plus"
          onPress={() => router.push({ pathname: '/library', params: { mode: 'choose' } })}
          style={styles.half}
        />
        <SecondaryButton
          label={t('plan.fromProgram')}
          onPress={() => router.push({ pathname: '/programs', params: { mode: 'choose' } })}
          style={styles.half}
        />
      </View>
      {rows.length > 0 ? (
        <Text variant="footnote" color="textTertiary" align="center">
          {t('plan.touchExercise')}
        </Text>
      ) : null}
    </View>
  );
}

function Content({ day }: { readonly day: PlanDay }) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const haptics = useHaptics();
  const editor = useDayEditor();
  const { top, bottom } = useSafeAreaInsets();
  const leave = () => {
    router.back();
    editor.close();
  };
  const save = () => {
    if (!editor.save()) return;
    haptics.setSaved();
    router.back();
  };
  return (
    <View style={[styles.screen, { paddingTop: top + spacing.x4 }]}>
      <FormBar
        title={t(editor.isNew() ? 'plan.newDay' : 'plan.editDay')}
        cancel={t('workout.cancel')}
        save={t('plan.save')}
        canSave={editor.canSave()}
        onCancel={leave}
        onSave={save}
      />
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: bottom + spacing.x34 }]}
      >
        <Name day={day} />
        <Weekdays day={day} />
        <Exercises day={day} />
        {editor.isNew() ? null : (
          <TextButton
            label={t('plan.removeDay')}
            isDestructive
            onPress={() => router.push('/plan/remove')}
          />
        )}
      </ScrollView>
    </View>
  );
}

type Params = {
  readonly id: string;
  /** A new day may begin with an exercise, or with everything that was just trained. */
  readonly exercise?: string;
  readonly session?: string;
};

function copyWorkout(editor: DayEditor, history: HistoryRepository, session: string): void {
  editor.rename(history.workout(session)?.name ?? '');
  for (const { exerciseId, sets } of history.exercisesOf(session)) {
    const count = new Set(sets.map(({ place }) => place)).size;
    if (count > 0 && editor.add(exerciseId)) {
      const item = editor.view()?.items.at(-1);
      if (item) editor.change(item.id, { sets: count });
    }
  }
}

/** B4 EdycjaTreningu. Everything happens on a copy until "Zapisz". */
export function DayScreen() {
  const router = useRouter();
  const styles = useStyles();
  const { id = '', exercise, session } = useLocalSearchParams<Params>();
  const { repository } = useHistory();
  const editor = useDayEditor();
  const day = useEditedDay();
  useEffect(() => {
    if (id === 'new') {
      editor.openNew(null);
      if (exercise) editor.add(exercise);
      if (session) copyWorkout(editor, repository, session);
    } else if (!editor.open(id)) router.back();
    // Opened once for the address; what happens later is the work of the person.
  }, [editor, id, exercise, session, repository, router]);
  return day ? <Content day={day} /> : <View style={styles.screen} />;
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: layout.screenMargin, paddingTop: spacing.x14, gap: spacing.x12 },
  name: { paddingHorizontal: spacing.x16, paddingVertical: spacing.x14, gap: spacing.x4 },
  input: { color: colors.text, fontSize: 20, fontWeight: '700', padding: 0 },
  weekdays: { flexDirection: 'row', gap: spacing.x6 },
  weekday: {
    flex: 1,
    minHeight: 34,
    borderRadius: radius.segmentSmall,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayOn: { backgroundColor: colors.accent },
  exercises: { marginTop: spacing.x10, gap: spacing.x10 },
  buttons: { flexDirection: 'row', gap: spacing.x10 },
  half: { flex: 1 },
}));
