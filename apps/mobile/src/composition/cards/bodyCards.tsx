import { spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { CardDefinition, CardProps, CardSummary } from '@/core/presentation/CardDefinition';
import type { Muscle } from '@/core/domain/Muscle';
import {
  kilograms,
  LONGEST_REST_MS,
  readinessOf,
  useHistory,
  useHistoryTexts,
  useHistoryVersion,
  type Readiness,
} from '@/features/history';
import { useExerciseSearch } from '@/features/library';
import { useBodyWeight } from '@/features/profile';
import { formatShortDate } from '@/platform/format/format';
import {
  BodyMap,
  Card,
  CardFace,
  FittedChart,
  makeStyles,
  SectionHeader,
  Symbol,
  Text,
} from '@/ui';

import { useContainer } from '../ContainerProvider';
import { useToday } from '../useToday';

const CHART = 44;
const MONTH = 30;
const MAP = 26;
const MAP_LARGE = 52;
const MOST_MUSCLES = 3;

function useMonthOfWeight() {
  const all = useBodyWeight();
  const today = useToday();
  return useMemo(() => {
    const from = today.plusDays(-MONTH).toString();
    const month = all.filter(({ date }) => date >= from);
    return { last: all.at(-1) ?? null, values: month.map(({ grams }) => grams) };
  }, [all, today]);
}

const NBSP = ' ';

/** The same card stands on two screens. */
export const weightOf = (
  screen: CardDefinition['screen'],
  type: 'weight' | 'bodyWeight',
): CardDefinition => ({
  type,
  screen,
  category: 'body',
  sizes: ['small', 'large'],
  useSummary(): CardSummary {
    const { t } = useTranslation();
    const { last } = useMonthOfWeight();
    const count = useBodyWeight().length;
    return {
      hasData: last !== null,
      detail: last ? `${kilograms(last.grams)}${NBSP}kg` : t('cards.detail.weight'),
      recommended: count > 2 ? t('cards.why.weight') : null,
    };
  },
  Card({ size }: CardProps) {
    const { t } = useTranslation();
    const router = useRouter();
    const { difference } = useHistoryTexts();
    const { last, values } = useMonthOfWeight();
    if (!last) return null;
    const value = `${kilograms(last.grams)}${NBSP}kg`;
    const [first = last.grams] = values;
    const change = difference('weight', last.grams - first);
    const hasTrend = values.length > 1;
    const height = size === 'large' ? CHART * 2 : CHART;
    return (
      <CardFace
        title={t('cards.name.weight')}
        value={value}
        detail={hasTrend ? t('cards.inMonth', { change }) : formatShortDate(last.date)}
        onPress={() => router.push('/me/weight')}
      >
        {hasTrend ? (
          <FittedChart values={values} height={height} accessibilityLabel={value} />
        ) : null}
      </CardFace>
    );
  },
  Preview: () => <Symbol name="scalemass.fill" size={26} color="accent" />,
});

function useReadiness(): Readiness & { readonly hasData: boolean } {
  const { clock } = useContainer();
  const { repository } = useHistory();
  const version = useHistoryVersion();
  const exercises = useExerciseSearch().find('');
  const today = useToday();
  return useMemo(() => {
    const now = clock.now().getTime();
    const musclesOf = new Map(
      exercises.map(({ id, primaryMuscles }) => [String(id), primaryMuscles]),
    );
    const workouts = version >= 0 && today ? repository.workouts() : [];
    const efforts = workouts
      .filter(({ endedAt }) => now - endedAt < LONGEST_REST_MS)
      .flatMap(({ id, endedAt }) =>
        repository.exercisesOf(id).map(({ exerciseId, sets }) => ({
          endedAt,
          muscles: musclesOf.get(exerciseId) ?? [],
          sets: new Set(sets.filter(({ isWarmup }) => !isWarmup).map(({ place }) => place)).size,
        })),
      );
    return { ...readinessOf(efforts, now), hasData: workouts.length > 0 };
  }, [clock, repository, version, exercises, today]);
}

/** A few names say enough; the figure shows the rest. */
function useMuscleNames() {
  const { t } = useTranslation();
  return (muscles: readonly Muscle[]): string => {
    const names = muscles.slice(0, MOST_MUSCLES).map((muscle) => t(`muscle.${muscle}`));
    const more = muscles.length - names.length;
    return names.join(', ') + (more > 0 ? ` +${more}` : '');
  };
}

const ready: CardDefinition = {
  type: 'ready',
  screen: 'home',
  category: 'body',
  sizes: ['small', 'large'],
  useSummary(): CardSummary {
    const { t } = useTranslation();
    const { hasData } = useReadiness();
    return { hasData, detail: t('cards.detail.ready') };
  },
  Card({ size }: CardProps) {
    const { t } = useTranslation();
    const styles = useStyles();
    const names = useMuscleNames();
    const { ready: rested, resting } = useReadiness();
    const isLarge = size === 'large';
    const map = <BodyMap width={isLarge ? MAP_LARGE : MAP} main={rested} helping={resting} />;
    const value = resting.length === 0 ? t('cards.allReady') : t('cards.resting');
    const detail = resting.length === 0 ? undefined : names(resting);
    if (!isLarge) {
      return (
        <CardFace title={t('cards.name.ready')} value={value} detail={detail}>
          {map}
        </CardFace>
      );
    }
    return (
      <Card style={styles.map}>
        {map}
        <View accessible style={styles.mapTexts}>
          <SectionHeader title={t('cards.name.ready')} />
          <Text variant="subhead" color="textSecondary">
            {[value, detail].filter(Boolean).join(': ')}
          </Text>
        </View>
      </Card>
    );
  },
  Preview: function ReadyPreview() {
    const { ready: rested, resting } = useReadiness();
    return <BodyMap width={MAP} main={rested} helping={resting} />;
  },
};

/** What the body tells. */
export const BODY_CARDS: readonly CardDefinition[] = [weightOf('home', 'weight'), ready];

const useStyles = makeStyles(() => ({
  map: { flexDirection: 'row', alignItems: 'center', gap: spacing.x16, padding: spacing.x16 },
  mapTexts: { flex: 1, gap: spacing.x6 },
}));
