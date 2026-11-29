import { effects, layout, radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useToday } from '@/composition/useToday';
import { formatLongDate } from '@/platform/format/format';
import { useIsOffline } from '@/platform/network/useIsOffline';
import {
  Appear,
  Card,
  Glow,
  ListGroup,
  makeStyles,
  OfflinePill,
  PrimaryButton,
  ScreenTab,
  SectionHeader,
  Text,
  Touchable,
} from '@/ui';

import type { Overview, PlannedDay, WeekTile } from '../domain/overview';
import { Elapsed } from './Elapsed';
import { NoPlanScreen } from './NoPlanScreen';
import { useWorkoutTexts } from './useWorkoutTexts';
import { useOverview, useWorkout, useWorkoutStore } from './WorkoutContext';

const SHOWN_IN_PLAN = 3;
const GLOW_SIZE = 400;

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

function RunningCard() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const name = useWorkout((view) => view?.name ?? '');
  const startedAt = useWorkout((view) => view?.startedAt ?? null);
  return (
    <HeroCard>
      <View style={styles.heroTexts}>
        <Text variant="eyebrowCaps" color="accent" isUppercase>
          {t('workout.running')}
        </Text>
        <Text variant="title1" accessibilityRole="header">
          {name}
        </Text>
        {startedAt ? <Elapsed since={startedAt} variant="subhead" color="textSecondary" /> : null}
      </View>
      <PrimaryButton
        label={t('workout.resume')}
        symbol="play.fill"
        onPress={() => router.push('/workout/session')}
      />
    </HeroCard>
  );
}

function HeroCard({ children }: { readonly children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <Card cornerRadius={radius.cardHero} style={styles.hero}>
      <View pointerEvents="none" style={styles.clip}>
        <Glow opacity={effects.glow.medium} style={styles.glow} />
      </View>
      {children}
    </Card>
  );
}

function ExerciseChips({ day }: { readonly day: PlannedDay }) {
  const styles = useStyles();
  const { chips } = useWorkoutTexts();
  return (
    <View style={styles.chips} accessibilityElementsHidden>
      {chips(day.exercises).map((label, index) => (
        <View key={label} style={styles.chip}>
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
      {today ? <ExerciseChips day={today.day} /> : null}
      {today && !today.isDone ? (
        <PrimaryButton label={t('workout.start')} symbol="play.fill" onPress={start} />
      ) : null}
    </HeroCard>
  );
}

function Tile({ tile }: { readonly tile: WeekTile }) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { weekdayShort, weekdayLong } = useWorkoutTexts();
  const isToday = tile.state === 'today';
  const isLit = tile.state !== 'open';
  return (
    <Card
      cornerRadius={radius.chip}
      style={[styles.tile, isToday ? styles.tileToday : styles.tileOther]}
    >
      <View
        accessible
        accessibilityLabel={`${weekdayLong(tile.weekday)}, ${t(`workout.state.${tile.state}`)}`}
        style={styles.tileContent}
      >
        <Text variant="footnoteStrong" color={isLit ? 'text' : 'textSecondary'}>
          {weekdayShort(tile.weekday)}
        </Text>
        <View style={[styles.dot, isLit && styles.dotLit]} />
      </View>
    </Card>
  );
}

function ThisWeek({ week, doneCount }: Pick<Overview, 'week' | 'doneCount'>) {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <SectionHeader
        title={t('workout.thisWeek')}
        detail={t('workout.doneOf', { done: doneCount, all: week.length })}
      />
      <View style={styles.week}>
        {week.map((tile) => (
          <Tile key={`${tile.weekday} ${tile.day.id}`} tile={tile} />
        ))}
      </View>
    </View>
  );
}

/** Editing a day joins in Session 7, so the rows do not pretend to lead somewhere. */
function Upcoming({ upcoming }: Pick<Overview, 'upcoming'>) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { list, weekdayShort, weekdayLong } = useWorkoutTexts();
  return (
    <View style={styles.section}>
      <SectionHeader title={t('tabs.plan')} />
      <ListGroup>
        {upcoming.map(({ day, weekday }) => (
          <View
            key={`${weekday} ${day.id}`}
            accessible
            accessibilityLabel={`${weekdayLong(weekday)}, ${day.name}, ${list(day.exercises, SHOWN_IN_PLAN)}`}
            style={styles.row}
          >
            <Text variant="footnoteStrong" color="textSecondary" style={styles.rowDay} isUppercase>
              {weekdayShort(weekday)}
            </Text>
            <View style={styles.rowTexts}>
              <Text variant="bodyRowStrong">{day.name}</Text>
              <Text variant="footnote" color="textSecondary" numberOfLines={1}>
                {list(day.exercises, SHOWN_IN_PLAN)}
              </Text>
            </View>
          </View>
        ))}
      </ListGroup>
    </View>
  );
}

/** A1 Main. */
export function MainScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const today = useToday();
  const isOffline = useIsOffline();
  const isRunning = useWorkout((view) => view !== null);
  const overview = useOverview();
  if (overview.choices.length === 0 && !isRunning) return <NoPlanScreen />;
  return (
    <ScreenTab title={t('tabs.workout')} eyebrow={formatLongDate(today)} hasGlow={false}>
      <OfflinePill isVisible={isOffline && !isRunning} label={t('offline')} />
      <Appear style={styles.first}>
        {isRunning ? <RunningCard /> : <TodayCard today={overview.today} />}
      </Appear>
      <Appear index={1}>
        <ThisWeek week={overview.week} doneCount={overview.doneCount} />
      </Appear>
      <Appear index={2}>
        <Upcoming upcoming={overview.upcoming} />
      </Appear>
    </ScreenTab>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  first: { marginTop: spacing.x22 },
  hero: { padding: spacing.x22, gap: spacing.x18 },
  heroTexts: { gap: spacing.x6 },
  // The glow is clipped, the shadow of the button is not.
  clip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.cardHero,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  glow: { position: 'absolute', top: -160, right: -140, width: GLOW_SIZE, height: GLOW_SIZE },
  spread: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.x6 },
  chip: {
    backgroundColor: colors.fill1,
    borderRadius: spacing.x10,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.x10,
    paddingVertical: spacing.x6,
  },
  section: { marginTop: spacing.x26, gap: spacing.x12 },
  week: { flexDirection: 'row', gap: spacing.x8 },
  tile: { flex: 1, borderWidth: 1.5 },
  tileToday: { borderColor: colors.accent },
  tileOther: { borderColor: 'transparent' },
  tileContent: { alignItems: 'center', gap: spacing.x8, paddingVertical: spacing.x12 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.fill2 },
  dotLit: { backgroundColor: colors.accent },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x14,
    paddingHorizontal: spacing.x16,
    paddingVertical: spacing.x14,
  },
  rowDay: { minWidth: 36 },
  rowTexts: { flex: 1, gap: spacing.x2 },
}));
