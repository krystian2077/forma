import { layout, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useToday } from '@/composition/useToday';
import { CardGrid, CustomizePill } from '@/features/cards';
import { formatLongDate } from '@/platform/format/format';
import { useIsOffline } from '@/platform/network/useIsOffline';
import {
  Appear,
  Arrive,
  makeStyles,
  OfflinePill,
  PrimaryButton,
  ScreenTab,
  SecondaryButton,
  Text,
  Touchable,
  useLargeText,
} from '@/ui';

import type { Overview, PlannedDay } from '../domain/overview';
import { HeroCard } from './HeroCard';
import { MeButton } from './MeButton';
import { NoPlanScreen } from './NoPlanScreen';
import { DayLine } from './DayLine';
import { RunningCard } from './RunningCard';
import { useWorkoutTexts } from './useWorkoutTexts';
import { useOverview, useWorkout, useWorkoutStore } from './WorkoutContext';

function OtherTraining() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Touchable
      accessibilityLabel={t('workout.other')}
      hitSlop={layout.minTouchTarget / 3}
      onPress={() => router.push('/workout/choose')}
    >
      <Text variant="calloutStrong" color="textSecondary">
        {t('workout.other')}
      </Text>
    </Touchable>
  );
}

function ExerciseChips({ day }: { readonly day: PlannedDay }) {
  const styles = useStyles();
  const { chips } = useWorkoutTexts();
  return (
    <View style={styles.chips} accessibilityElementsHidden>
      {chips(day.exercises).map((label, index) => (
        <View key={index} style={styles.chip}>
          <Text variant="footnote" color={index < 2 ? 'textOnCardDim' : 'textSecondary'}>
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

interface Look {
  readonly eyebrow: string;
  readonly title: string;
  readonly meta: string;
  readonly button: { readonly label: string; readonly isMain: boolean; readonly go: () => void };
}

/** One state of Today, first match wins (docs/22 §5). The button keeps its place in all of them. */
function useLook(today: Overview['today'], upcoming: Overview['upcoming']): Look {
  const { t } = useTranslation();
  const router = useRouter();
  const store = useWorkoutStore();
  const { size, ago, weekdayOn } = useWorkoutTexts();
  const tomorrow = useToday().plusDays(1).isoWeekday;
  const choose = () => router.push('/workout/choose');
  if (!today) {
    const next = upcoming[0];
    return {
      eyebrow: t('workout.freeDay'),
      title: next ? t('workout.nextIs', { name: next.day.name }) : t('workout.freeDay'),
      meta: next
        ? next.weekday === tomorrow
          ? t('workout.tomorrow')
          : weekdayOn(next.weekday)
        : '',
      button: { label: t('workout.chooseTraining'), isMain: false, go: choose },
    };
  }
  const { day } = today;
  if (today.isDone)
    return {
      eyebrow: t('workout.doneEyebrow'),
      title: day.name,
      meta: size(day.exercises.length, day.sets),
      button: { label: t('workout.seeHistory'), isMain: false, go: () => router.push('/history') },
    };
  if (day.exercises.length === 0)
    return {
      eyebrow: t('workout.todayLabel'),
      title: day.name,
      meta: t('workout.emptyDay'),
      button: {
        label: t('workout.addExercises'),
        isMain: false,
        go: () => router.push({ pathname: '/plan/day/[id]', params: { id: day.id } }),
      },
    };
  const when = today.daysAgo === null ? [] : [t('workout.last', { when: ago(today.daysAgo) })];
  const start = () => {
    if (store.start(day.id) !== 'NothingToDo') router.push('/workout/session');
  };
  return {
    eyebrow: today.isNext ? t('workout.nextEyebrow') : t('workout.todayLabel'),
    title: day.name,
    meta: [size(day.exercises.length, day.sets), ...when].join(' · '),
    button: { label: t('workout.start'), isMain: true, go: start },
  };
}

function TodayCard({ today, upcoming }: Pick<Overview, 'today' | 'upcoming'>) {
  const styles = useStyles();
  const { eyebrow, title, meta, button } = useLook(today, upcoming);
  // Large text gets a second line instead of losing its end; the button still keeps its place per size.
  const lines = useLargeText() ? 2 : 1;
  return (
    <HeroCard>
      <View style={styles.heroTexts}>
        <View style={styles.spread}>
          <Text variant="eyebrowCaps" color="accent" isUppercase>
            {eyebrow}
          </Text>
          <OtherTraining />
        </View>
        <Text variant="title1" accessibilityRole="header" numberOfLines={lines}>
          {title}
        </Text>
        {/* Always there, even empty: the button below must not move between states. */}
        <Text variant="subhead" color="textSecondary" numberOfLines={lines}>
          {meta || ' '}
        </Text>
      </View>
      {button.isMain ? (
        <PrimaryButton label={button.label} symbol="play.fill" onPress={button.go} />
      ) : (
        <SecondaryButton label={button.label} onPress={button.go} />
      )}
      {today && !today.isDone ? <ExerciseChips day={today.day} /> : null}
    </HeroCard>
  );
}

/** A1 Main. */
export function MainScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const today = useToday();
  const isOffline = useIsOffline();
  const isRunning = useWorkout((view) => view !== null);
  const overview = useOverview();
  if (overview.choices.length === 0 && !isRunning) return <NoPlanScreen />;
  return (
    <ScreenTab
      title={t('tabs.workout')}
      eyebrow={formatLongDate(today)}
      hasGlow={false}
      action={<MeButton />}
    >
      <Appear style={styles.first}>
        {isRunning ? (
          <Arrive key="running">
            <RunningCard />
          </Arrive>
        ) : (
          <TodayCard today={overview.today} upcoming={overview.upcoming} />
        )}
      </Appear>
      {isRunning ? null : <DayLine />}
      {/* Below Today: appearing, it moves nothing that a finger aims at. */}
      <OfflinePill isVisible={isOffline && !isRunning} label={t('offline')} />
      <CardGrid screen="home" />
      <View style={styles.customize}>
        <CustomizePill
          label={t('cards.customizeScreen')}
          onPress={() => router.push({ pathname: '/cards/[screen]', params: { screen: 'home' } })}
        />
      </View>
    </ScreenTab>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  customize: { alignItems: 'center', marginTop: spacing.x26 },
  first: { marginTop: spacing.x22 },
  heroTexts: { gap: spacing.x6 },
  spread: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x6 },
  chip: {
    backgroundColor: colors.fill1,
    borderRadius: spacing.x10,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.x10,
    paddingVertical: spacing.x6,
  },
}));
