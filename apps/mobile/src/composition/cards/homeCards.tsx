import { spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { CardDefinition, CardProps, CardSummary } from '@/core/presentation/CardDefinition';
import { useHistory, useHistoryVersion } from '@/features/history';
import { ThisWeek, Upcoming, useOverview, useWorkoutTexts } from '@/features/workout';
import { formatClock } from '@/platform/format/format';
import { CardFace, makeStyles, ProgressSegments, Ring, Symbol, Text } from '@/ui';

import { useToday } from '../useToday';
import { BODY_CARDS } from './bodyCards';

const RING = 46;
const RING_WIDTH = 7;

const Number = ({ value, unit }: { readonly value: string; readonly unit?: string }) => {
  const styles = useStyles();
  return (
    <View style={styles.number}>
      <Text variant="title2Small" maxFontSizeMultiplier={1.2}>
        {value}
      </Text>
      {unit ? (
        <Text variant="calloutStrong" color="textSecondary" maxFontSizeMultiplier={1.2}>
          {unit}
        </Text>
      ) : null}
    </View>
  );
};

function useWeek() {
  const { t } = useTranslation();
  const { week, doneCount } = useOverview();
  const all = week.length;
  return { done: doneCount, all, text: t('workout.doneOf', { done: doneCount, all }) };
}

function WeekRing({ diameter = RING }: { readonly diameter?: number }) {
  const { done, all, text } = useWeek();
  const progress = all === 0 ? 0 : done / all;
  return (
    <Ring
      diameter={diameter}
      thickness={RING_WIDTH}
      progress={progress}
      accessibilityLabel={text}
    />
  );
}

const weekGoal: CardDefinition = {
  type: 'weekGoal',
  screen: 'home',
  category: 'progress',
  sizes: ['small'],
  useSummary(): CardSummary {
    const { all, text } = useWeek();
    return { hasData: all > 0, detail: text };
  },
  Card() {
    const { t } = useTranslation();
    const { text } = useWeek();
    return (
      <CardFace title={t('cards.name.weekGoal')} value={text}>
        <WeekRing />
      </CardFace>
    );
  },
  Preview: () => <WeekRing />,
};

function Segments() {
  const { done, all, text } = useWeek();
  const styles = useStyles();
  return (
    <View style={styles.segments}>
      <ProgressSegments total={Math.max(1, all)} completed={done} accessibilityLabel={text} />
    </View>
  );
}

const thisWeek: CardDefinition = {
  type: 'thisWeek',
  screen: 'home',
  category: 'plan',
  sizes: ['large', 'small'],
  useSummary(): CardSummary {
    const { t } = useTranslation();
    const { week } = useOverview();
    return { hasData: week.length > 0, detail: t('cards.detail.thisWeek') };
  },
  Card({ size }: CardProps) {
    const { t } = useTranslation();
    const { week, doneCount, missed, dropped } = useOverview();
    const { text } = useWeek();
    if (size === 'large') {
      return <ThisWeek week={week} doneCount={doneCount} missed={missed} dropped={dropped} />;
    }
    return (
      <CardFace title={t('cards.name.thisWeek')} value={text}>
        <Segments />
      </CardFace>
    );
  },
  Preview: Segments,
};

const plan: CardDefinition = {
  type: 'plan',
  screen: 'home',
  category: 'plan',
  sizes: ['large', 'small'],
  useSummary(): CardSummary {
    const { t } = useTranslation();
    const { upcoming } = useOverview();
    return { hasData: upcoming.length > 0, detail: t('cards.detail.plan') };
  },
  Card({ size }: CardProps) {
    const { t } = useTranslation();
    const router = useRouter();
    const { upcoming } = useOverview();
    const { weekdayLong, size: sizeOf } = useWorkoutTexts();
    const [next] = upcoming;
    if (size === 'large') return <Upcoming upcoming={upcoming} />;
    if (!next) return null;
    const { day, weekday } = next;
    return (
      <CardFace
        title={t('cards.next', { when: weekdayLong(weekday) })}
        value={day.name}
        detail={sizeOf(day.exercises.length, day.sets)}
        onPress={() => router.push({ pathname: '/plan/day/[id]', params: { id: day.id } })}
      />
    );
  },
  Preview: () => <Symbol name="list.bullet.rectangle" size={26} color="accent" />,
};

function useLastWorkout() {
  const { repository } = useHistory();
  const version = useHistoryVersion();
  return useMemo(
    () => (version >= 0 ? (repository.workouts()[0] ?? null) : null),
    [repository, version],
  );
}

const lastWorkout: CardDefinition = {
  type: 'lastWorkout',
  screen: 'home',
  category: 'progress',
  sizes: ['small'],
  useSummary(): CardSummary {
    const { t } = useTranslation();
    const last = useLastWorkout();
    return { hasData: last !== null, detail: last?.name ?? t('cards.detail.lastWorkout') };
  },
  Card() {
    const { t } = useTranslation();
    const router = useRouter();
    const today = useToday();
    const { ago } = useWorkoutTexts();
    const last = useLastWorkout();
    if (!last) return null;
    const when = ago(Math.max(0, last.date.daysUntil(today)));
    return (
      <CardFace
        title={t('cards.name.lastWorkout')}
        value={last.name}
        detail={`${when} · ${formatClock(last.seconds)}`}
        onPress={() => router.push({ pathname: '/history/[id]', params: { id: last.id } })}
      />
    );
  },
  Preview: function LastPreview() {
    const last = useLastWorkout();
    return <Number value={formatClock(last?.seconds ?? 0)} />;
  },
};

/** The cards of the main screen that need no module (docs/06 §4). */
export const HOME_CARDS: readonly CardDefinition[] = [
  weekGoal,
  thisWeek,
  plan,
  ...BODY_CARDS,
  lastWorkout,
];

const useStyles = makeStyles(() => ({
  segments: { alignSelf: 'stretch' },
  number: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.x4 },
}));
