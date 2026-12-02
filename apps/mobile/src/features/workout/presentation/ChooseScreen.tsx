import { radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { makeStyles, Sheet, Text, TextButton, Touchable } from '@/ui';

import type { Choice } from '../domain/overview';
import { useWorkoutTexts } from './useWorkoutTexts';
import { useOverview, useWorkoutStore } from './WorkoutContext';

/** "Mam 30 minut": the day of the plan, as much of it as fits. */
const SHORT = 30;

interface ChoiceRowProps {
  readonly choice: Choice;
  readonly onPress: () => void;
}

function ChoiceRow({ choice, onPress }: ChoiceRowProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { size, ago, weekdayShort, weekdayLong } = useWorkoutTexts();
  const { day, weekday, isToday, daysAgo } = choice;
  const meta = size(day.exercises.length, day.sets);
  const when = isToday ? t('workout.todayByPlan') : daysAgo === null ? '' : ago(daysAgo);
  const spoken = [weekday ? weekdayLong(weekday) : '', day.name, meta, when].filter(Boolean);
  return (
    <Touchable
      accessibilityLabel={spoken.join(', ')}
      scale="card"
      feedback="press"
      onPress={onPress}
      style={[styles.row, isToday && styles.today]}
    >
      <View style={styles.day}>
        <Text variant="footnoteStrong" color="textOnCardDim" isUppercase>
          {weekday ? weekdayShort(weekday) : '–'}
        </Text>
      </View>
      <View style={styles.texts}>
        <Text variant="body">{day.name}</Text>
        <Text variant="footnote" color="textSecondary">
          {meta}
        </Text>
      </View>
      <Text
        variant={isToday ? 'captionStrong' : 'footnote'}
        color={isToday ? 'accent' : 'textTertiary'}
      >
        {when}
      </Text>
    </Touchable>
  );
}

/** A2 Wybór. A day without exercises has nothing to start. */
export function ChooseScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const store = useWorkoutStore();
  const { choices, today } = useOverview();
  const choose = (choice: Pick<Choice, 'day'>, minutes: number | null = null) => {
    if (store.start(choice.day.id, minutes) === 'NothingToDo') return;
    router.back();
    router.push('/workout/session');
  };
  return (
    <Sheet title={t('workout.choose')} closeLabel={t('close')} onClose={() => router.back()}>
      {choices
        .filter(({ day }) => day.exercises.length > 0)
        .map((choice) => (
          <ChoiceRow
            key={`${choice.weekday} ${choice.day.id}`}
            choice={choice}
            onPress={() => choose(choice)}
          />
        ))}
      {today && !today.isDone && today.day.exercises.length > 0 ? (
        <TextButton
          label={t('workout.short', { minutes: SHORT, name: today.day.name })}
          onPress={() => choose(today, SHORT)}
        />
      ) : null}
      <Text variant="footnote" color="textTertiary" align="center" style={styles.note}>
        {t('workout.emptyFields')}
      </Text>
      <TextButton
        label={t('workout.free')}
        onPress={() => {
          router.back();
          router.push('/start/quick');
        }}
      />
    </Sheet>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x14,
    padding: spacing.x16,
    borderRadius: radius.cardTile,
    borderCurve: 'continuous',
    backgroundColor: colors.fill1,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  today: { borderColor: colors.accent },
  day: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: radius.thumb,
    borderCurve: 'continuous',
    backgroundColor: colors.fill2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: 3 },
  note: { marginTop: spacing.x8 },
}));
