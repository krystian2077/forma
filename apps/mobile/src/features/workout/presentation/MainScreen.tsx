import { layout, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useToday } from '@/composition/useToday';
import { CardGrid, CustomizePill } from '@/features/cards';
import { formatLongDate } from '@/platform/format/format';
import { useIsOffline } from '@/platform/network/useIsOffline';
import { Appear, makeStyles, OfflinePill, PrimaryButton, ScreenTab, Text, Touchable } from '@/ui';

import type { Overview, PlannedDay } from '../domain/overview';
import { HeroCard } from './HeroCard';
import { MeButton } from './MeButton';
import { NoPlanScreen } from './NoPlanScreen';
import { RecoveryLine } from './RecoveryLine';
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

function TodayCard({ today }: Pick<Overview, 'today'>) {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const store = useWorkoutStore();
  const { size, ago } = useWorkoutTexts();
  const start = () => {
    if (today && store.start(today.day.id) !== 'NothingToDo') router.push('/workout/session');
  };
  const meta = today && [
    size(today.day.exercises.length, today.day.sets),
    ...(today.daysAgo === null ? [] : [t('workout.last', { when: ago(today.daysAgo) })]),
  ];
  return (
    <HeroCard>
      <View style={styles.heroTexts}>
        <View style={styles.spread}>
          <Text variant="eyebrowCaps" color="accent" isUppercase>
            {t('workout.todayLabel')}
          </Text>
          <OtherTraining />
        </View>
        <Text variant="title1" accessibilityRole="header">
          {today ? today.day.name : t('workout.freeDay')}
        </Text>
        {meta ? (
          <Text variant="subhead" color="textSecondary">
            {today.isDone ? t('workout.doneToday') : meta.join(' · ')}
          </Text>
        ) : null}
      </View>
      <RecoveryLine />
      {today ? <ExerciseChips day={today.day} /> : null}
      {today && !today.isDone && today.day.exercises.length > 0 ? (
        <PrimaryButton label={t('workout.start')} symbol="play.fill" onPress={start} />
      ) : null}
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
      <OfflinePill isVisible={isOffline && !isRunning} label={t('offline')} />
      <Appear style={styles.first}>
        {isRunning ? <RunningCard /> : <TodayCard today={overview.today} />}
      </Appear>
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
