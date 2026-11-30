import { spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  PLACES,
  quickWorkout,
  swapped,
  useEquipmentName,
  useExerciseSearch,
  type Exercise,
  type Focus,
  type Place,
} from '@/features/library';
import { minutesOf, useDayEditor, useEditedDay, usePlanTexts, type PlanDay } from '@/features/plan';
import { useWorkoutStore } from '@/features/workout';
import {
  CircleButton,
  ExerciseThumb,
  ListGroup,
  makeStyles,
  Note,
  PrimaryButton,
  ScreenFooter,
  ScreenPush,
  SecondaryButton,
  Text,
  useHaptics,
} from '@/ui';

type Params = { focus?: Focus; place?: Place; time?: string };

const REST_S = 120;

interface RowProps {
  readonly item: PlanDay['items'][number];
  readonly exercise: Exercise;
  readonly onSwap: () => void;
}

function Row({ item, exercise, onSwap }: RowProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { amount } = usePlanTexts();
  const equipmentName = useEquipmentName();
  const detail = `${amount(item)} · ${equipmentName(exercise.equipmentDetail ?? exercise.equipment)}`;
  return (
    <View style={styles.row}>
      <ExerciseThumb main={exercise.primaryMuscles} helping={exercise.secondaryMuscles} />
      <View accessible accessibilityLabel={`${exercise.shortName}, ${detail}`} style={styles.texts}>
        <Text variant="bodyRowStrong">{exercise.shortName}</Text>
        <Text variant="footnote" color="textSecondary">
          {detail}
        </Text>
      </View>
      <CircleButton
        symbol="arrow.triangle.swap"
        diameter={34}
        iconSize={15}
        accessibilityLabel={`${t('quick.swap')}: ${exercise.shortName}`}
        onPress={onSwap}
      />
    </View>
  );
}

/** The workout being put together is the same kind of draft as a day of the plan. */
function useDraft() {
  const { t } = useTranslation();
  const { focus, place = 'gym', time } = useLocalSearchParams<Params>();
  const editor = useDayEditor();
  const all = useExerciseSearch().all();
  const isKnown = PLACES.includes(place);
  const name = focus ? t(`quick.focus.${focus}`) : t('quick.free');
  useEffect(() => {
    const minutes = time === '30' ? 30 : time === '45' ? 45 : time === '60' ? 60 : null;
    const items = focus && isKnown ? quickWorkout(all, { focus, place, minutes }) : [];
    editor.openDraft(
      name,
      items.map(({ exercise, sets, reps }) => ({ exerciseId: exercise.id, sets, reps })),
    );
    return editor.close;
    // Once: what the person changes afterwards must not be made anew.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);
  return { name, place, all, editor };
}

/** OnbSzybkiTrening, and the empty workout. */
export function QuickWorkoutScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const haptics = useHaptics();
  const workout = useWorkoutStore();
  const { name, place, all, editor } = useDraft();
  const day = useEditedDay();
  const { exercises, minutes } = usePlanTexts();
  const rows = (day?.items ?? []).flatMap((item) => {
    const exercise = all.find(({ id }) => id === item.exerciseId);
    return exercise ? [{ item, exercise }] : [];
  });

  const swap = (index: number) => {
    const items = rows.map(({ item, exercise }) => ({
      exercise,
      sets: item.sets,
      reps: item.reps ?? ([8, 12] as const),
    }));
    const next = swapped(all, place, { items, index })[index];
    const row = rows[index];
    if (next && row) editor.replace(row.item.id, next.exercise.id);
    haptics.selection();
  };
  const start = () => {
    const result = workout.startWith(
      name,
      rows.map(({ exercise }) => exercise.id),
    );
    if (result === 'NothingToDo') return;
    router.dismissTo('/');
    router.push('/workout/session');
  };
  const rested = rows.map(({ item }) => ({ sets: item.sets, restS: item.restS ?? REST_S }));
  return (
    <ScreenPush
      title={name}
      backLabel={t('back')}
      footer={
        <ScreenFooter>
          <PrimaryButton
            label={t('quick.start')}
            symbol="play.fill"
            isDisabled={rows.length === 0}
            onPress={start}
          />
        </ScreenFooter>
      }
    >
      <Text variant="subhead" color="textSecondary" style={styles.lead}>
        {rows.length > 0
          ? `${exercises(rows.length)} · ${minutes(minutesOf(rested))}`
          : t('quick.nothingYet')}
      </Text>
      <View style={styles.list}>
        {rows.length > 0 ? (
          <ListGroup>
            {rows.map(({ item, exercise }, index) => (
              <Row key={item.id} item={item} exercise={exercise} onSwap={() => swap(index)} />
            ))}
          </ListGroup>
        ) : null}
        <SecondaryButton
          label={t('workout.addExercise')}
          symbol="plus"
          onPress={() => router.push({ pathname: '/library', params: { mode: 'choose' } })}
        />
        <Note text={t('quick.note')} />
      </View>
    </ScreenPush>
  );
}

const useStyles = makeStyles(() => ({
  lead: { marginTop: spacing.x4, marginHorizontal: spacing.x4 },
  list: { marginTop: spacing.x16, gap: spacing.x12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x12,
    paddingHorizontal: spacing.x14,
    paddingVertical: spacing.x10,
  },
  texts: { flex: 1, gap: spacing.x2 },
}));
