import { sessions, sets } from '@/platform/db/schema/training';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';

import { WorkoutStore } from '../application/WorkoutStore';
import type { SessionId } from '../domain/Session';
import type { Key } from '../domain/setDraft';
import { createSqliteWorkoutRepository } from '../infrastructure/sqliteWorkoutRepository';
import { addDay } from './createPlan';

export const START = new Date(2026, 10, 30, 18, 0).getTime();
export const MINUTE = 60_000;

const ITEMS = [
  { key: 'pulldown', shortName: 'Lat pulldown', sets: 2 },
  { key: 'squat', isUnilateral: true, sets: 1 },
  { key: 'push_up', setType: 'reps_only' as const, sets: 1 },
];

export function setUp(items: Parameters<typeof addDay>[2] = ITEMS) {
  const phone = createLocalDatabase(START);
  addDay(phone, 'day', items);
  let now = START;
  let count = 0;
  let later: (work: () => void) => void = (work) => work();
  const setLater = (next: (work: () => void) => void) => {
    later = next;
  };
  const neverLater = () => setLater(() => undefined);
  let onFinished: (id: SessionId) => void = () => undefined;
  const setOnFinished = (next: typeof onFinished) => {
    onFinished = next;
  };
  let areSupersetsOn = true;
  const setSupersets = (isOn: boolean) => {
    areSupersetsOn = isOn;
  };
  let percent = 0;
  const setLighter = (next: number) => {
    percent = next;
  };
  let isLighterWeek = () => false;
  /** A lighter week, or where to ask about it. */
  const setLighterWeek = (next: boolean | (() => boolean)) => {
    isLighterWeek = typeof next === 'boolean' ? () => next : next;
  };
  const repository = createSqliteWorkoutRepository(phone.local);
  const createStore = () =>
    new WorkoutStore({
      repository,
      clock: { now: () => new Date(now) },
      ids: { next: () => `id-${(count += 1)}` },
      defer: (work) => later(work),
      onFinished: (id) => onFinished(id),
      hasSupersets: () => areSupersetsOn,
      lighterBy: () => percent,
      isLighterWeek: () => isLighterWeek(),
    });
  const store = createStore();
  const advance = (milliseconds: number) => {
    now += milliseconds;
    phone.setTime(now);
  };
  const type = (text: string, on = store) => [...text].forEach((key) => on.press(key as Key));
  const save = (kg: string, reps: string, on = store) => {
    type(kg, on);
    on.primary();
    type(reps, on);
    return on.primary();
  };
  const rows = (on = store) => on.view()?.rows.map(({ label, state }) => `${label} ${state}`);
  const storedSets = () =>
    phone.db
      .select()
      .from(sets)
      .all()
      .filter(({ deleted_at }) => deleted_at === null);
  const session = () => phone.db.select().from(sessions).get();
  return {
    ...phone,
    repository,
    store,
    createStore,
    advance,
    type,
    save,
    rows,
    storedSets,
    session,
    neverLater,
    later: setLater,
    setOnFinished,
    setSupersets,
    setLighter,
    setLighterWeek,
  };
}

/** A workout from the plan, already running. */
export const started = (items?: Parameters<typeof addDay>[2]) => {
  const world = setUp(items);
  expect(world.store.start('day')).toBe('Started');
  return world;
};
