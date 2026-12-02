import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import { useContainer } from '@/composition/ContainerProvider';
import { useModule, useModules } from '@/composition/modules';
import { useToday } from '@/composition/useToday';
import { useBodyWeight } from '@/features/profile';
import { useSetting, useSettings } from '@/features/settings';
import { LineView, SecondaryButton, Sheet, Text, type SymbolName } from '@/ui';

import { dayLineOf, type DayLine as Line } from '../domain/dayLine';
import { useWorkoutTexts } from './useWorkoutTexts';
import { useAgenda, useOverview, useRecovery } from './WorkoutContext';

const SYMBOLS: Partial<Record<Line['kind'], SymbolName>> = {
  recovery: 'sparkles',
  message: 'text.quote',
};

const LONG_AWAY_MS = 30 * 60_000;

/** The hour when the screen was seen; only a long time away reads it anew. */
function useHour(): number {
  const { clock } = useContainer();
  const [hour, setHour] = useState(() => clock.now().getHours());
  useEffect(() => {
    let leftAt = clock.now().getTime();
    const subscription = AppState.addEventListener('change', (state) => {
      const now = clock.now();
      if (state !== 'active') leftAt = now.getTime();
      else if (now.getTime() - leftAt >= LONG_AWAY_MS) setHour(now.getHours());
    });
    return () => subscription.remove();
  }, [clock]);
  return hour;
}

/** Only those who asked for a morning reminder are asked here too. */
function useIsUnweighed(today: string): boolean {
  const [at] = useSetting('body.weighIn');
  const weights = useBodyWeight();
  return at !== '' && !weights.some(({ date }) => date === today);
}

function useLine(): { line: Line; today: string; hour: number } {
  const agenda = useAgenda();
  const { days, sessions } = useSyncExternalStore(agenda.subscribe, agenda.get);
  const overview = useOverview();
  const today = useToday();
  const hour = useHour();
  const recovery = useRecovery()?.percent ?? null;
  const { isEnabled: hasNotes } = useModule('workoutNote');
  const isUnweighed = useIsUnweighed(today.toString());
  const line = useMemo(
    () => dayLineOf({ overview, sessions, days, today, hour, recovery, hasNotes, isUnweighed }),
    [overview, sessions, days, today, hour, recovery, hasNotes, isUnweighed],
  );
  return { line, today: today.toString(), hour };
}

function useText(line: Line): string {
  const { t } = useTranslation();
  const { size, ago } = useWorkoutTexts();
  switch (line.kind) {
    case 'recovery':
      return line.percent > 0
        ? t('hints.lighter', { percent: line.percent })
        : t('hints.sameWeights');
    case 'weight':
      return t('line.weight');
    case 'message':
      return t('line.message', { when: ago(line.daysAgo), text: line.text });
    case 'tomorrow':
      return t('line.tomorrow', {
        name: line.day.name,
        size: size(line.day.exercises.length, line.day.sets),
      });
    case 'first':
      return t(`line.first.${line.count}`);
    case 'last':
      return line.name
        ? t('line.last', { name: line.name, when: ago(line.daysAgo) })
        : t('line.lastFree', { when: ago(line.daysAgo) });
    case 'calm':
      return t('line.calm');
  }
}

/** Linijka dnia: one line of a fixed place, never empty, with at most one thing to do. */
export function DayLine() {
  const [isOn] = useSetting('home.line');
  return isOn ? <LineRow /> : null;
}

/** What the core says first; modules speak only where none of these has anything to say. */
const FIRST: ReadonlySet<Line['kind']> = new Set(['recovery', 'weight', 'message']);

function CoreLine({ line }: { readonly line: Line }) {
  const { t } = useTranslation();
  const router = useRouter();
  const text = useText(line);
  const why = () => router.push({ pathname: '/workout/line', params: { kind: line.kind } });
  const actions: Partial<
    Record<Line['kind'], { label: string; spoken: string; onPress: () => void }>
  > = {
    weight: {
      label: t('line.weigh'),
      spoken: t('line.weigh'),
      onPress: () => router.push('/me/weight'),
    },
    recovery: {
      label: t('hints.change'),
      spoken: `${t('hints.change')}: ${text}`,
      onPress: () => router.push('/workout/recovery'),
    },
  };
  const action = actions[line.kind];
  return (
    <LineView
      text={text}
      {...(SYMBOLS[line.kind] ? { symbol: SYMBOLS[line.kind] } : {})}
      {...(action ? { action } : {})}
      onWhy={why}
    />
  );
}

/** Each module gets its turn, in its order; the last one falls back to the core. */
function ModuleLines({
  fallback,
  today,
  hour,
}: {
  readonly fallback: ReactNode;
  readonly today: string;
  readonly hour: number;
}) {
  const modules = useModules();
  useSyncExternalStore(useSettings().subscribe, () =>
    modules
      .lines()
      .map(({ id }) => id)
      .join(),
  );
  return modules
    .lines()
    .reduceRight<ReactNode>(
      (rest, { id, Line: Own }) => <Own key={id} fallback={rest} today={today} hour={hour} />,
      fallback,
    );
}

function LineRow() {
  const { line, today, hour } = useLine();
  const core = <CoreLine line={line} />;
  if (FIRST.has(line.kind)) return core;
  return <ModuleLines fallback={core} today={today} hour={hour} />;
}

/** Why this line, and how to have none: the app explains itself and can be quiet (docs/22 §5). */
export function LineSheet() {
  const { t } = useTranslation();
  const router = useRouter();
  const { kind = 'calm' } = useLocalSearchParams<{ kind: string }>();
  const [, setOn] = useSetting('home.line');
  return (
    <Sheet title={t('line.why')} closeLabel={t('close')} onClose={() => router.back()}>
      <Text variant="body" color="textSecondary">
        {t(`line.because.${kind as Line['kind']}`)}
      </Text>
      <Text variant="footnote" color="textTertiary">
        {t('line.order')}
      </Text>
      <SecondaryButton
        label={t('line.off')}
        onPress={() => {
          setOn(false);
          router.back();
        }}
      />
    </Sheet>
  );
}
