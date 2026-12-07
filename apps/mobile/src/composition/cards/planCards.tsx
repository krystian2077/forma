import { radius, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { CardDefinition, CardSummary } from '@/core/presentation/CardDefinition';
import { kilograms, useHistory, useHistoryVersion } from '@/features/history';
import { loadOf, levelOf, musclesOf, PartBars, type PartLoad } from '@/features/library';
import { minutesOf, usePlan, usePlanExercises, usePlanLoad, usePlanTexts } from '@/features/plan';
import { useGoal } from '@/features/proposals';
import { useOverview } from '@/features/workout';
import { BodyMap, Card, makeStyles, Symbol, Text, Touchable } from '@/ui';

import { useModule } from '../modules';
import { useToday } from '../useToday';

const SHOWN = 3;
const MAP = 62;
const NBSP = ' ';
const WEEK = 7;

interface SectionProps {
  readonly title: string;
  readonly detail: string;
  readonly children: ReactNode;
}

function Section({ title, detail, children }: SectionProps) {
  const styles = useStyles();
  return (
    <Card cornerRadius={radius.setGrid} style={styles.card}>
      <View style={styles.head}>
        <Text variant="bodyRowStrong" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="callout" color="textSecondary">
          {detail}
        </Text>
      </View>
      {children}
    </Card>
  );
}

/** The training of today until it is done, then the next one in the week. */
function useNext() {
  const { today, upcoming } = useOverview();
  const { isoWeekday } = useToday();
  const days = usePlan()?.days ?? [];
  const tile =
    today && !today.isDone ? { day: today.day, weekday: isoWeekday, inDays: 0 } : upcoming[0];
  const day = days.find((one) => one.id === tile?.day.id);
  if (!tile || !day) return null;
  const after = ((tile.weekday - isoWeekday - 1 + WEEK) % WEEK) + 1;
  return { day, weekday: tile.weekday, inDays: 'inDays' in tile ? tile.inDays : after };
}

function LastTime({
  itemId,
  exerciseId,
}: {
  readonly itemId: string;
  readonly exerciseId: string;
}) {
  const { t } = useTranslation();
  const styles = useStyles();
  const { records } = useHistory();
  const version = useHistoryVersion();
  const name = usePlanExercises().find(exerciseId)?.name ?? '–';
  const last = version >= 0 ? records.of(exerciseId).points.at(-1) : undefined;
  const accepted = useGoal(itemId);
  const goal = useModule('smartPlan').isEnabled ? accepted : null;
  const reps = `${last?.reps}`;
  const text =
    last && last.grams > 0 ? `${kilograms(last.grams)}${NBSP}kg${NBSP}×${NBSP}${reps}` : reps;
  return (
    <View accessible style={styles.row}>
      <Text variant="subhead" style={styles.name}>
        {name}
      </Text>
      {goal !== null ? (
        <Text variant="callout" color="accent">
          {t('cards.goal', { kg: kilograms(goal) })}
        </Text>
      ) : last ? (
        <Text variant="callout" color="textSecondary">
          {t('cards.lastTime')} <Text variant="calloutStrong">{text}</Text>
        </Text>
      ) : null}
    </View>
  );
}

const nextWorkout: CardDefinition = {
  type: 'nextWorkout',
  screen: 'plan',
  category: 'plan',
  sizes: ['large'],
  useSummary(): CardSummary {
    const { t } = useTranslation();
    return { hasData: useNext() !== null, detail: t('cards.detail.nextWorkout') };
  },
  Card() {
    const { t } = useTranslation();
    const router = useRouter();
    const { weekdayLong, exercises } = usePlanTexts();
    const next = useNext();
    if (!next) return null;
    const { day, weekday, inDays } = next;
    const when = inDays === 0 ? t('cards.today') : inDays === 1 ? t('cards.tomorrow') : null;
    const more = day.items.length - SHOWN;
    return (
      <Touchable
        accessibilityLabel={`${t('cards.name.nextWorkout')}, ${day.name}`}
        scale="card"
        onPress={() => router.push({ pathname: '/plan/day/[id]', params: { id: day.id } })}
      >
        <Section title={t('cards.name.nextWorkout')} detail={when ?? weekdayLong(weekday)}>
          <Text variant="title3">{day.name}</Text>
          {day.items.slice(0, SHOWN).map(({ id, exerciseId }) => (
            <LastTime key={id} itemId={id} exerciseId={exerciseId} />
          ))}
          {more > 0 ? (
            <Text variant="callout" color="textSecondary">
              +{exercises(more)}
            </Text>
          ) : null}
        </Section>
      </Touchable>
    );
  },
  Preview: () => <Symbol name="calendar" size={26} color="accent" />,
};

const namesOf = (load: readonly PartLoad[], name: (part: PartLoad['part']) => string): string =>
  load.map(({ part }) => name(part).toLowerCase()).join(', ');

function usePartLoad() {
  const { t } = useTranslation();
  const efforts = usePlanLoad();
  const load = loadOf(efforts);
  const name = (part: PartLoad['part']) => t(`library.part.${part}`);
  const little = load.filter(({ sets }) => ['none', 'little'].includes(levelOf(sets)));
  return { efforts, load, max: load[0]?.sets ?? 0, little: namesOf(little, name), name };
}

const planBalance: CardDefinition = {
  type: 'planBalance',
  screen: 'plan',
  category: 'plan',
  sizes: ['large'],
  useSummary(): CardSummary {
    const { t } = useTranslation();
    return { hasData: usePartLoad().max > 0, detail: t('cards.detail.planBalance') };
  },
  Card() {
    const { t } = useTranslation();
    const { load, max, little } = usePartLoad();
    return (
      <Section title={t('cards.name.planBalance')} detail={t('balance.weekly')}>
        <PartBars load={load} max={max} />
        <Text variant="footnote" color="textSecondary">
          {t('balance.line')} {little ? t('balance.below', { parts: little }) : ''}
        </Text>
      </Section>
    );
  },
  Preview: () => <Symbol name="chart.bar.fill" size={26} color="accent" />,
};

const muscleMap: CardDefinition = {
  type: 'muscleMap',
  screen: 'plan',
  category: 'plan',
  sizes: ['large'],
  useSummary(): CardSummary {
    const { t } = useTranslation();
    return { hasData: usePartLoad().max > 0, detail: t('cards.detail.muscleMap') };
  },
  Card() {
    const { t } = useTranslation();
    const styles = useStyles();
    const { efforts, load, name } = usePartLoad();
    const { main, helping } = musclesOf(efforts);
    const most = namesOf(
      load.slice(0, SHOWN).filter(({ sets }) => sets > 0),
      name,
    );
    const least = namesOf(load.slice(-2), name);
    return (
      <Card cornerRadius={radius.setGrid} style={[styles.card, styles.map]}>
        <BodyMap width={MAP} main={main} helping={helping} />
        <View accessible style={styles.mapTexts}>
          <Text variant="bodyRowStrong">{t('cards.name.muscleMap')}</Text>
          <Text variant="callout" color="textSecondary">
            {t('balance.most', { parts: most })}
          </Text>
          <Text variant="callout" color="textSecondary">
            {t('balance.least', { parts: least })}
          </Text>
        </View>
      </Card>
    );
  },
  Preview: () => <Symbol name="figure.stand" size={26} color="accent" />,
};

const HOUR = 60;

const weekTime: CardDefinition = {
  type: 'weekTime',
  screen: 'plan',
  category: 'plan',
  sizes: ['large'],
  useSummary(): CardSummary {
    const { t } = useTranslation();
    const hasData = (usePlan()?.days ?? []).some(({ weekdays }) => weekdays.length > 0);
    return { hasData, detail: t('cards.detail.weekTime') };
  },
  Card() {
    const { t } = useTranslation();
    const { days: daysText } = usePlanTexts();
    const days = usePlan()?.days ?? [];
    const count = days.reduce((sum, { weekdays }) => sum + weekdays.length, 0);
    const minutes = days.reduce(
      (sum, { items, weekdays }) => sum + minutesOf(items) * weekdays.length,
      0,
    );
    const [hours, rest] = [Math.floor(minutes / HOUR), minutes % HOUR];
    return (
      <Section title={t('cards.name.weekTime')} detail={daysText(count)}>
        <Text variant="title2Small">{t('cards.hours', { hours, minutes: rest })}</Text>
      </Section>
    );
  },
  Preview: () => <Symbol name="clock.fill" size={26} color="accent" />,
};

/** The sections under a plan (docs/06 §4). */
export const PLAN_CARDS: readonly CardDefinition[] = [
  nextWorkout,
  planBalance,
  muscleMap,
  weekTime,
];

const useStyles = makeStyles(() => ({
  card: { padding: spacing.x16, gap: spacing.x12 },
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: spacing.x8,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: spacing.x8,
  },
  name: { flexShrink: 1 },
  map: { flexDirection: 'row', alignItems: 'center', gap: spacing.x16 },
  mapTexts: { flex: 1, gap: spacing.x6 },
}));
