import { spacing } from '@forma/design';
import { getRandomBytes } from 'expo-crypto';
import { count, isNotNull } from 'drizzle-orm';
import { useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { v7 } from 'uuid';

import type { AccountScope } from '@/composition/AccountScope';
import { useAccountScope } from '@/composition/AccountScopeContext';
import { createId } from '@/core/domain/Id';
import { LocalDate } from '@/core/domain/LocalDate';
import { Reps } from '@/core/domain/Reps';
import { Weight } from '@/core/domain/Weight';
import { useEnter } from '@/features/account';
import { API_URL } from '@/platform/config/config';
import { outbox } from '@/platform/db/schema/sync';
import { sets } from '@/platform/db/schema/training';
import { OfflinePill, SecondaryButton, Text, TextButton } from '@/ui';

import { GallerySection } from './GallerySection';

const newId = () => v7({ random: getRandomBytes(16) });

/** Finished at once: it would take the place of a workout from the plan. */
function saveTestSet({ sessions, workout, workouts, exercises }: AccountScope): void {
  const known = exercises.all()[0];
  if (!known || workout.view()) return;
  const now = new Date();
  const weight = Weight.fromKilograms(22.5);
  const reps = Reps.of(10);
  const sessionId = createId<'Session'>(newId());
  const exercise = createId<'SessionExercise'>(newId());
  sessions.start({
    id: sessionId,
    name: 'Test',
    date: LocalDate.fromInstant(now),
    startedAt: now,
  });
  sessions.addExercise({
    id: exercise,
    sessionId,
    exerciseId: createId(known.id),
    position: 0,
  });
  sessions.saveSet({
    id: createId(newId()),
    sessionExerciseId: exercise,
    position: 0,
    side: 'both',
    isWarmup: false,
    weight: weight.ok ? weight.value : null,
    addedWeight: null,
    reps: reps.ok ? reps.value : null,
    completedAt: now,
  });
  workouts.close(sessionId, 'finished', now);
  workout.reload();
}

/** A string, so that React can compare two snapshots. */
function describeData({ local: { db } }: AccountScope): string {
  const total = db.select({ n: count() }).from(sets).get()?.n ?? 0;
  const waiting = db.select({ n: count() }).from(outbox).get()?.n ?? 0;
  const parked =
    db.select({ n: count() }).from(outbox).where(isNotNull(outbox.parked)).get()?.n ?? 0;
  return `Serie: ${total} · do wysłania: ${waiting} · odłożone: ${parked}`;
}

function describeSync({ sync }: AccountScope): string {
  const { isRunning, last } = sync.current();
  return `Sync: ${isRunning ? 'trwa' : 'stoi'} · ostatnio: ${last ?? 'nigdy'}`;
}

function Status({ scope }: { readonly scope: AccountScope }) {
  const sync = useSyncExternalStore(scope.sync.subscribe, () => describeSync(scope));
  // Read again whenever a cycle ends or a button is touched.
  return (
    <View style={{ gap: spacing.x4 }}>
      <Text variant="footnote">{`API: ${API_URL ?? 'brak adresu'}`}</Text>
      <Text variant="footnote">{`Konto: ${scope.userId.slice(0, 8)}`}</Text>
      <Text variant="footnote">{sync}</Text>
      <Text variant="footnote">{describeData(scope)}</Text>
    </View>
  );
}

function Panel({ scope }: { readonly scope: AccountScope }) {
  const { active } = useAccountScope();
  const enter = useEnter();
  const [, refresh] = useState(0);
  const [isPillShown, setIsPillShown] = useState(false);
  const run = (work: () => unknown) => () => {
    work();
    refresh((value) => value + 1);
  };
  return (
    <View style={{ gap: spacing.x10 }}>
      <Status scope={scope} />
      <SecondaryButton label="Zapisz testową serię" onPress={run(() => saveTestSet(scope))} />
      <SecondaryButton label="Synchronizuj teraz" onPress={run(() => scope.sync.request())} />
      <SecondaryButton
        label="Pigułka Offline"
        onPress={() => setIsPillShown((isShown) => !isShown)}
      />
      <OfflinePill isVisible={isPillShown} label="Offline · wszystko zapisuje się na telefonie" />
      <SecondaryButton label="Zaloguj ponownie" onPress={() => void enter()} />
      <TextButton label="Wyloguj" onPress={() => void active.signOut()} />
      <TextButton
        label="Wyczyść dane tego konta na telefonie"
        onPress={() => void active.eraseAndSignOut()}
      />
    </View>
  );
}

/** Development only: what synchronization is doing, and the ways to provoke it. */
export function DevPanelSection() {
  const { scope } = useAccountScope();
  return (
    <GallerySection title="Dane i konto">
      {scope ? <Panel scope={scope} /> : <Text variant="footnote">Nikt nie jest zalogowany</Text>}
    </GallerySection>
  );
}
