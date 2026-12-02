import { layout, spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, View } from 'react-native';

import { useContainer } from '@/composition/ContainerProvider';
import { useModule } from '@/composition/modules';
import { useToday } from '@/composition/useToday';
import { makeStyles, Symbol, Text, Touchable } from '@/ui';

import { dayLineOf, type DayLine as Line } from '../domain/dayLine';
import { useWorkoutTexts } from './useWorkoutTexts';
import { useAgenda, useOverview, useRecovery } from './WorkoutContext';

const SYMBOLS: Partial<Record<Line['kind'], 'sparkles' | 'text.quote'>> = {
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

function useLine(): Line {
  const agenda = useAgenda();
  const { days, sessions } = useSyncExternalStore(agenda.subscribe, agenda.get);
  const overview = useOverview();
  const today = useToday();
  const hour = useHour();
  const recovery = useRecovery()?.percent ?? null;
  const { isEnabled: hasNotes } = useModule('workoutNote');
  return useMemo(
    () => dayLineOf({ overview, sessions, days, today, hour, recovery, hasNotes }),
    [overview, sessions, days, today, hour, recovery, hasNotes],
  );
}

function useText(line: Line): string {
  const { t } = useTranslation();
  const { size, ago } = useWorkoutTexts();
  switch (line.kind) {
    case 'recovery':
      return line.percent > 0
        ? t('hints.lighter', { percent: line.percent })
        : t('hints.sameWeights');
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
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const line = useLine();
  const text = useText(line);
  return (
    <View style={styles.line}>
      <Symbol
        name={SYMBOLS[line.kind] ?? 'circle.fill'}
        size={line.kind === 'recovery' ? 14 : 6}
        color={line.kind === 'recovery' ? 'accent' : 'textTertiary'}
      />
      <Text variant="footnote" color="textSecondary" style={styles.text}>
        {text}
      </Text>
      {line.kind === 'recovery' ? (
        <Touchable
          accessibilityLabel={`${t('hints.change')}: ${text}`}
          hitSlop={12}
          onPress={() => router.push('/workout/recovery')}
        >
          <Text variant="footnoteStrong" color="accent">
            {t('hints.change')}
          </Text>
        </Touchable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.x8,
    minHeight: layout.minTouchTarget,
    marginTop: spacing.x10,
    paddingHorizontal: layout.titleInset,
  },
  text: { flex: 1 },
}));
