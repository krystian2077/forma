import type { Payload } from '@forma/api';

import { createId } from '@/core/domain/Id';
import { LocalDate } from '@/core/domain/LocalDate';
import { Reps } from '@/core/domain/Reps';
import type { Result } from '@/core/domain/Result';
import { Weight } from '@/core/domain/Weight';
import { createDevice, setClocks, type Device } from '@/features/sync/testing/createDevice';
import { FakeServer } from '@/features/sync/testing/fakeServer';
import {
  createSqliteSessionRepository,
  createSqliteWorkoutRepository,
  createTotalsAfterPull,
} from '@/features/workout';
import { findRow, payloadOf } from '@/platform/db/rows';

/** The same workout on two phones of one person, for tests: docs/design/005. */

export const SESSION = createId<'Session'>('s1');
export const EXERCISE = createId<'SessionExercise'>('e1');

export const value = <T>(result: Result<T, string>): T => {
  if (!result.ok) throw new Error(result.error);
  return result.value;
};

export function twoPhones() {
  const server = new FakeServer();
  server.now = 1_000;
  const withTotals = (device: Device) => ({
    ...device,
    sessions: createSqliteSessionRepository(device.local),
  });
  const phone = withTotals(
    createDevice(server, (local) => ({
      onApplied: createTotalsAfterPull(local),
    })),
  );
  const tablet = withTotals(
    createDevice(server, (local) => ({
      onApplied: createTotalsAfterPull(local),
    })),
  );
  return { server, phone, tablet, at: (now: number) => setClocks(server, now, [phone, tablet]) };
}

export type Phone = ReturnType<typeof twoPhones>['phone'];

export const begin = (phone: Phone) => {
  phone.sessions.start({
    id: SESSION,
    name: 'Góra',
    date: value(LocalDate.parse('2026-12-07')),
    startedAt: new Date(1_000),
  });
  phone.sessions.addExercise({
    id: EXERCISE,
    sessionId: SESSION,
    exerciseId: createId('bench'),
    position: 0,
  });
};

export const saveSet = (phone: Phone, id: string, [position, kg]: readonly [number, number]) =>
  phone.sessions.saveSet({
    id: createId(id),
    sessionExerciseId: EXERCISE,
    position,
    side: 'both',
    isWarmup: false,
    weight: value(Weight.fromGrams(kg * 1000)),
    addedWeight: null,
    reps: value(Reps.of(10)),
    completedAt: new Date(2_000),
  });

export const end = (phone: Phone, at: number) =>
  createSqliteWorkoutRepository(phone.local).close(SESSION, 'finished', new Date(at));

export const sessionRow = (phone: Phone): Payload<'sessions'> => {
  const row = findRow(phone.db, { table: 'sessions', id: SESSION });
  if (!row) throw new Error('No workout');
  return payloadOf('sessions', row) as Payload<'sessions'>;
};

export const exerciseRow = (position: number): Payload<'session_exercises'> => ({
  created_at: 1_000,
  session_id: SESSION,
  exercise_id: 'bench',
  position,
  skipped: false,
  set_type: 'weight_reps',
});

export const statusOn = (phone: Phone) => phone.sessions.find(SESSION)?.status;
export const sessionOnServer = (server: FakeServer) =>
  server.content()['sessions/s1'] as Record<string, unknown> | undefined;
