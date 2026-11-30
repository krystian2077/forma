import { radius, spacing } from '@forma/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { loadOf, PartBars, useExerciseSearch, type Exercise } from '@/features/library';
import {
  AccentSurface,
  Appear,
  Card,
  ListGroup,
  ListRow,
  makeStyles,
  Note,
  PrimaryButton,
  ScreenFooter,
  ScreenPush,
  SectionHeader,
  Symbol,
  Text,
  useHaptics,
} from '@/ui';

import { generatePlan } from '../domain/generator';
import type { GeneratedDay, GeneratedPlan, PoolExercise } from '../domain/planRequest';
import { fromParams, toRequest, type Answers } from './forMe';
import { usePlan, usePlanStore } from './PlanContext';
import { usePlanTexts } from './usePlanTexts';

const MARK = 60;

const toPool = (exercises: readonly Exercise[]): readonly PoolExercise[] =>
  exercises.filter(({ isOwn }) => !isOwn);

/** After the first frame: the plan takes a moment, and the screen should slide in meanwhile. */
function useGenerated(answers: Answers) {
  const exercises = useExerciseSearch().find('');
  const [plan, setPlan] = useState<GeneratedPlan | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setPlan(generatePlan(toPool(exercises), toRequest(answers))), 0);
    return () => clearTimeout(timer);
  }, [exercises, answers]);
  return { plan, exercises };
}

function useDayName() {
  const { t } = useTranslation();
  return ({ kind, letter }: GeneratedDay): string =>
    [t(`forMe.day.${kind}`), letter].filter(Boolean).join(' ');
}

function Days({
  days,
  exercises,
}: {
  days: readonly GeneratedDay[];
  exercises: readonly Exercise[];
}) {
  const { weekdayShort } = usePlanTexts();
  const nameOf = useDayName();
  const styles = useStyles();
  const names = new Map(exercises.map(({ key, shortName }) => [key, shortName]));
  return (
    <ListGroup>
      {days.map((day) => (
        <ListRow
          key={day.key}
          title={nameOf(day)}
          subtitle={day.items.map(({ exercise }) => names.get(exercise) ?? '').join(', ')}
          icon={
            <View style={styles.day}>
              <Text variant="captionStrong" color="accent" isUppercase maxFontSizeMultiplier={1.2}>
                {weekdayShort(day.weekday)}
              </Text>
            </View>
          }
        />
      ))}
    </ListGroup>
  );
}

function useLoad({ days }: GeneratedPlan, exercises: readonly Exercise[]) {
  return useMemo(() => {
    const known = new Map(exercises.map((one) => [one.key, one]));
    const efforts = days.flatMap(({ items }) =>
      items.flatMap(({ exercise, sets }) => {
        const found = known.get(exercise);
        if (!found) return [];
        return [{ main: found.primaryMuscles, helping: found.secondaryMuscles, sets }];
      }),
    );
    return loadOf(efforts);
  }, [days, exercises]);
}

interface WhyProps {
  readonly answers: Answers;
  readonly plan: GeneratedPlan;
  readonly load: ReturnType<typeof loadOf>;
}

/** Why the plan looks like this, from its own numbers. */
function useWhy({ answers, plan, load }: WhyProps): string {
  const { t } = useTranslation();
  const { days, sets: setsText } = usePlanTexts();
  const { goal, wanted, groups, limits } = answers;
  const wantedText = wanted.map((part) => {
    const sets = load.find((one) => one.part === part)?.sets ?? 0;
    return t('forMe.why.wanted', { part: t(`library.part.${part}`), sets: setsText(sets) });
  });
  return [
    t(`forMe.why.${goal}`, { days: days(plan.days.length) }),
    ...wantedText,
    groups.length === 0 ? t('forMe.why.nothing') : '',
    limits.length > 0 ? t('forMe.why.limits') : '',
    plan.broken.length > 0 ? t('forMe.why.broken') : '',
  ]
    .filter(Boolean)
    .join(' ');
}

interface ResultProps {
  readonly answers: Answers;
  readonly plan: GeneratedPlan;
  readonly exercises: readonly Exercise[];
}

function Result({ answers, plan, exercises }: ResultProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const load = useLoad(plan, exercises);
  const why = useWhy({ answers, plan, load });
  return (
    <>
      <Appear style={styles.first}>
        <Days days={plan.days} exercises={exercises} />
      </Appear>
      <Appear index={1} style={styles.section}>
        <SectionHeader title={t('forMe.weekly')} detail={t('balance.weekly')} />
        <Card cornerRadius={radius.setGrid} style={styles.card}>
          <PartBars load={load} max={load[0]?.sets ?? 0} />
        </Card>
      </Appear>
      <Appear index={2} style={styles.section}>
        <Note text={why} />
      </Appear>
    </>
  );
}

/** PlanGotowy. Nothing is kept until one begins it. */
export function ReadyScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const haptics = useHaptics();
  const store = usePlanStore();
  const hasPlan = (usePlan()?.days.length ?? 0) > 0;
  const params = useLocalSearchParams();
  const text = JSON.stringify(params);
  const answers = useMemo(() => fromParams(JSON.parse(text) as Record<string, unknown>), [text]);
  const { plan, exercises } = useGenerated(answers);
  const nameOf = useDayName();
  const begin = () => {
    const days = plan?.days.map((day) => ({ ...day, name: nameOf(day) })) ?? [];
    if (!store.useGenerated(t('forMe.planName'), days)) return;
    haptics.setSaved();
    router.dismissTo('/plan');
  };
  return (
    <ScreenPush
      title={t('forMe.ready')}
      backLabel={t('back')}
      footer={
        <ScreenFooter>
          <PrimaryButton
            label={t('forMe.begin')}
            isDisabled={plan === null || plan.days.every(({ items }) => items.length === 0)}
            onPress={begin}
          />
          {hasPlan ? (
            <Text variant="footnote" color="textTertiary" align="center">
              {t('forMe.archives')}
            </Text>
          ) : null}
        </ScreenFooter>
      }
    >
      {plan ? (
        <Result answers={answers} plan={plan} exercises={exercises} />
      ) : (
        <View style={styles.waiting}>
          <AccentSurface cornerRadius={radius.card} style={styles.mark}>
            <Symbol name="sparkles" size={28} color="onAccent" />
          </AccentSurface>
          <Text variant="subhead" color="textSecondary">
            {t('forMe.making')}
          </Text>
        </View>
      )}
    </ScreenPush>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  first: { marginTop: spacing.x14 },
  section: { marginTop: spacing.x20, gap: spacing.x10 },
  card: { padding: spacing.x16 },
  day: {
    minWidth: 40,
    minHeight: 40,
    borderRadius: radius.icon42,
    borderCurve: 'continuous',
    backgroundColor: colors.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waiting: { marginTop: 80, alignItems: 'center', gap: spacing.x14 },
  mark: { width: MARK, height: MARK, alignItems: 'center', justifyContent: 'center' },
}));
