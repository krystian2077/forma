import { spacing } from '@forma/design';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, View } from 'react-native';

import { useContainer } from '@/composition/ContainerProvider';
import { useToday } from '@/composition/useToday';
import { LocalDate } from '@/core/domain/LocalDate';
import { makeStyles, PrimaryButton, SecondaryButton, Text, TextButton } from '@/ui';

import { isAbandoned } from '../domain/abandoned';
import { Elapsed } from './Elapsed';
import { HeroCard } from './HeroCard';
import { useWorkoutTexts } from './useWorkoutTexts';
import { useWorkout, useWorkoutStore } from './WorkoutContext';

const MINUTE = 60_000;

/** Looked at again every minute and on every return to the app. */
function useIsAbandoned(): boolean {
  const { clock } = useContainer();
  const lastActivity = useWorkout((view) => view?.lastActivityAt ?? null);
  const [now, setNow] = useState(() => clock.now());
  useEffect(() => {
    const look = () => setNow(clock.now());
    const timer = setInterval(look, MINUTE);
    const listener = AppState.addEventListener('change', look);
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, [clock]);
  return lastActivity !== null && isAbandoned(lastActivity, now);
}

function Abandoned() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const store = useWorkoutStore();
  const { ago } = useWorkoutTexts();
  const today = useToday();
  const name = useWorkout((view) => view?.name ?? '');
  const startedAt = useWorkout((view) => view?.startedAt ?? null);
  const lastActivity = useWorkout((view) => view?.lastActivityAt ?? 0);
  const days = startedAt ? Math.max(0, LocalDate.fromInstant(startedAt).daysUntil(today)) : 0;
  return (
    <HeroCard>
      <View style={styles.texts}>
        <Text variant="eyebrowCaps" color="accent" isUppercase>
          {t('workout.unfinished')}
        </Text>
        <Text variant="title1" accessibilityRole="header">
          {name}
        </Text>
        <Text variant="subhead" color="textSecondary">
          {ago(days)}
        </Text>
      </View>
      <View style={styles.buttons}>
        <PrimaryButton
          label={t('workout.finishAndSave')}
          onPress={() => store.finish(new Date(lastActivity))}
        />
        <SecondaryButton
          label={t('workout.resume')}
          onPress={() => router.push('/workout/session')}
        />
        <TextButton
          label={t('workout.discard')}
          isDestructive
          onPress={() => router.push('/workout/discard')}
        />
      </View>
    </HeroCard>
  );
}

function Running() {
  const { t } = useTranslation();
  const router = useRouter();
  const styles = useStyles();
  const name = useWorkout((view) => view?.name ?? '');
  const startedAt = useWorkout((view) => view?.startedAt ?? null);
  return (
    <HeroCard>
      <View style={styles.texts}>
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

/** "Trwa trening", or after six quiet hours "Niedokończony trening" (docs/05). */
export const RunningCard = () => (useIsAbandoned() ? <Abandoned /> : <Running />);

const useStyles = makeStyles(() => ({
  texts: { gap: spacing.x6 },
  buttons: { gap: spacing.x8 },
}));
