import { spacing } from '@forma/design';
import type { TFunction } from 'i18next';
import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { CardDefinition, CardSummary } from '@/core/presentation/CardDefinition';
import { planProgressOf, usePlan, type Milestone } from '@/features/plan';
import { useAgenda } from '@/features/workout';
import { pluralForm } from '@/platform/format/plural';
import { makeStyles, Symbol, Text } from '@/ui';

import { useToday } from '../useToday';
import { Section } from './PlanSection';

/** Week x of y of a ready-made plan; null for a plan that does not say how long it lasts. */
function useProgress() {
  const plan = usePlan();
  const agenda = useAgenda();
  const { sessions } = useSyncExternalStore(agenda.subscribe, agenda.get);
  const today = useToday();
  if (!plan?.length) return null;
  const ids = new Set(plan.days.map(({ id }) => id));
  return planProgressOf({
    length: plan.length,
    today,
    weekdays: plan.days.flatMap(({ weekdays }) => weekdays),
    done: sessions
      .filter(({ planDayId }) => planDayId && ids.has(planDayId))
      .map(({ date }) => date),
  });
}

const milestoneText = (t: TFunction, milestone: Milestone): string =>
  milestone.kind === 'half' || milestone.kind === 'end'
    ? t(`cards.progress.${milestone.kind}`, { week: milestone.week })
    : t(`cards.progress.${milestone.kind}`);

function WeekBars({ week, weeks }: { readonly week: number; readonly weeks: number }) {
  const styles = useStyles();
  return (
    <View style={styles.bars}>
      {Array.from({ length: weeks }, (_, index) => (
        <View
          key={index}
          style={[
            styles.bar,
            index < week - 1 ? styles.barDone : index === week - 1 ? styles.barNow : styles.barNext,
          ]}
        />
      ))}
    </View>
  );
}

export const planProgress: CardDefinition = {
  type: 'planProgress',
  screen: 'plan',
  category: 'plan',
  sizes: ['large'],
  useSummary(): CardSummary {
    const { t } = useTranslation();
    const hasData = useProgress() !== null;
    const unavailable = hasData ? null : t('cards.unavailable.planProgress');
    return { hasData, detail: t('cards.detail.planProgress'), unavailable };
  },
  Card() {
    const { t, i18n } = useTranslation();
    const styles = useStyles();
    const name = usePlan()?.name ?? '';
    const progress = useProgress();
    if (!progress) return null;
    const { week, weeks, milestone, done, planned } = progress;
    const length = t(`cards.weeks.${pluralForm(weeks, i18n.language)}`, { count: weeks });
    const count = t(`cards.progress.done.${pluralForm(planned, i18n.language)}`, { done, planned });
    const line = [milestoneText(t, milestone), planned > 0 ? count : ''].filter(Boolean).join(' ');
    const title = t('cards.progress.week', { week });
    const of = t('cards.progress.of', { weeks });
    return (
      <View
        accessible
        accessibilityLabel={[t('cards.name.planProgress'), `${title} ${of}`, line].join(', ')}
      >
        <Section title={t('cards.name.planProgress')} detail={`${name} · ${length}`}>
          <View style={styles.week}>
            <Text variant="title2">{title}</Text>
            <Text variant="subhead" color="textSecondary">
              {of}
            </Text>
          </View>
          <WeekBars week={week} weeks={weeks} />
          <Text variant="footnote" color="textSecondary">
            {line}
          </Text>
        </Section>
      </View>
    );
  },
  Preview: () => <Symbol name="target" size={26} color="accent" />,
};

const BAR = 8;
const BAR_BORDER = 1.5;

const useStyles = makeStyles(({ colors }) => ({
  week: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.x8 },
  bars: { flexDirection: 'row', gap: spacing.x4 },
  bar: { flex: 1, height: BAR, borderRadius: BAR / 2 },
  barDone: { backgroundColor: colors.accent },
  barNow: { backgroundColor: colors.accentSoft },
  barNext: { borderWidth: BAR_BORDER, borderColor: colors.fill2 },
}));
