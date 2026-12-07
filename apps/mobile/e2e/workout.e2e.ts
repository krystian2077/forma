import type { AccountScope } from '@/composition/AccountScope';
import type { WorkoutStore } from '@/features/workout';
import type { Key } from '@/features/workout/domain/setDraft';
import type { PlannedDay } from '@/features/workout/domain/overview';
import { badges, sessions, sets } from '@/platform/db/schema/training';
import { outbox } from '@/platform/db/schema/sync';

import { nodeFetch } from './nodeFetch';
import { APPLE, createPhone, reached, running, until } from './phone';
import { uuid } from './samples';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: {} }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-crypto', () => ({}));
jest.mock('@react-native-community/netinfo', () => ({}));

const person = `workout-${uuid()}`;

const type = (store: WorkoutStore, text: string) =>
  [...text].forEach((key) => store.press(key as Key));

const typed = (store: WorkoutStore) =>
  Object.values(store.view()?.draft?.cells ?? {}).filter(Boolean);

/** Fills whatever the exercise asks for, so one side and both sides look the same from here. */
function saveSet(store: WorkoutStore): void {
  for (let field = 0; field < 8; field += 1) {
    const active = store.view()?.draft?.active;
    if (!active) return;
    type(store, active.endsWith('kg') ? '42,5' : '10');
    const { kind } = store.primary();
    if (kind === 'saved') return;
    expect(kind).toBe('moved');
  }
  throw new Error('The set was never saved');
}

const totalOf = ({ db }: Awaited<ReturnType<typeof createPhone>>) =>
  db.select().from(sessions).all()[0]?.total_volume_g;

const dayWith = (name: RegExp, days: readonly PlannedDay[]) =>
  days.find(({ exercises }) => exercises.some((one) => name.test(one)));

function doEverything(store: WorkoutStore): void {
  const count = store.view()?.count ?? 0;
  for (let index = 0; index < count; index += 1) {
    store.go(index);
    if (!store.view()?.exercise.shape) store.skip();
    else for (let set = 0; set < 9 && store.view()?.draft; set += 1) saveSet(store);
    // Skipping goes on by itself.
    store.go(index);
  }
}

const recordsOfAll = ({ history }: AccountScope, session = '') =>
  history.repository.exercisesOf(session).map(({ exerciseId }) => history.records.of(exerciseId));

function correctFirstSet({ correction }: AccountScope, id: string, kg: string): void {
  expect(correction.open(id)).toBe(true);
  const [exercise] = correction.view()?.exercises ?? [];
  const [set] = exercise?.sets ?? [];
  if (!exercise || !set) throw new Error('Nothing to correct');
  const cell = exercise.shape?.isUnilateral ? 'left.kg' : 'both.kg';
  correction.touch({ exercise: exercise.key, set: set.key, cell });
  for (const key of kg) correction.press(key as Key);
  expect(correction.save()).toBe(true);
}

describe('a whole workout', () => {
  // A failed test leaves apps that would try to reach the server for ever.
  afterEach(() => running.forEach((kill) => kill()));

  it('is done offline, survives a killed app and reaches the second phone', async () => {
    const phone = await createPhone(person);
    const seeded = await nodeFetch(new Request(`${APPLE}/control/seed?user=${phone.userId}`));
    expect(seeded.status).toBe(200);

    let app = phone.launch();
    app.start();
    const legs = () => dayWith(/bułg/i, app.agenda.get().days);
    // The plan and the names of its exercises arrive apart.
    await until(() => legs() !== undefined);
    const dayId = legs()?.id ?? '';

    phone.setOnline(false);
    expect(app.workout.start(dayId)).toBe('Started');
    expect(typed(app.workout)).toEqual([]);
    saveSet(app.workout);
    type(app.workout, '4');
    await new Promise((resolve) => setTimeout(resolve, 20));

    app.kill();
    app = phone.launch();
    expect(app.workout.view()?.rows[0]?.state).toBe('saved');
    expect(typed(app.workout)).toEqual(['4']);
    app.workout.clear();

    doEverything(app.workout);
    expect(app.workout.next()).toBeNull();
    expect(app.workout.finish()).toBe('finished');
    const storedSets = () => phone.db.select().from(sets).all();
    const total = totalOf(phone);
    expect(storedSets().some(({ side }) => side === 'left')).toBe(true);
    expect(total).toBeGreaterThan(0);

    const kindsOf = ({ db }: Awaited<ReturnType<typeof createPhone>>) =>
      db
        .select()
        .from(badges)
        .all()
        .map(({ kind, level }) => `${kind} ${level}`)
        .sort();
    const id = app.history.repository.workouts()[0]?.id ?? '';
    expect(kindsOf(phone)).toContain('start null');
    expect(recordsOfAll(app, id).every(({ events }) => events.length === 0)).toBe(true);

    phone.setOnline(true);
    app.start();
    await until(() => phone.db.select().from(outbox).all().length === 0);
    await until(() => storedSets().every(({ version }) => version > 0));
    // Read after the server gave every row its version.
    const stored = storedSets();

    const second = await createPhone(person);
    const tablet = second.launch();
    tablet.start();
    await until(() => tablet.agenda.get().sessions.length === 1);
    // Records do not travel: the second phone counts them from the same sets.
    await tablet.history.records.refresh();
    expect(recordsOfAll(tablet, id)).toEqual(recordsOfAll(app, id));
    expect(kindsOf(second)).toEqual(kindsOf(phone));
    const byId = (rows: typeof stored) => [...rows].sort((a, b) => (a.id < b.id ? -1 : 1));
    expect(byId(second.db.select().from(sets).all())).toEqual(byId(stored));
    expect(totalOf(second)).toBe(total);

    correctFirstSet(app, id, '250');
    const heaviest = ({ history }: AccountScope) =>
      history.repository
        .exercisesOf(id)
        .map(({ exerciseId }) => history.records.of(exerciseId).heaviest?.grams);
    expect(heaviest(app)[0]).toBe(250_000);
    await reached(app, tablet, () => totalOf(second) === totalOf(phone));
    await tablet.history.records.refresh();
    expect(totalOf(second)).not.toBe(total);
    expect(heaviest(tablet)).toEqual(heaviest(app));

    expect(app.correction.open(id)).toBe(true);
    app.correction.remove();
    expect(heaviest(app)).toEqual([]);
    await reached(app, tablet, () => tablet.history.repository.workouts().length === 0);
    await tablet.history.records.refresh();
    expect(tablet.history.repository.knownFingerprints().size).toBe(0);
    expect(tablet.agenda.get().sessions).toEqual([]);
    // What was earned stays, also when the workout is gone (D-35).
    expect(kindsOf(second)).toContain('start null');
    tablet.close();
    app.close();
  });

  it('ends on both phones when one ends it while the other, offline, saves one more set', async () => {
    const someone = `workout-${uuid()}`;
    const phone = await createPhone(someone);
    const seeded = await nodeFetch(new Request(`${APPLE}/control/seed?user=${phone.userId}`));
    expect(seeded.status).toBe(200);
    const app = phone.launch();
    app.start();
    await until(() => dayWith(/bułg/i, app.agenda.get().days) !== undefined);
    expect(app.workout.start(dayWith(/bułg/i, app.agenda.get().days)?.id ?? '')).toBe('Started');
    saveSet(app.workout);
    await until(() => phone.db.select().from(outbox).all().length === 0);

    const second = await createPhone(someone);
    const tablet = second.launch();
    tablet.start();
    // The workout started on the phone runs on the tablet too.
    await until(() => tablet.workout.view() !== null);

    phone.setOnline(false);
    expect(tablet.workout.finish()).toBe('finished');
    await until(() => second.db.select().from(outbox).all().length === 0);
    saveSet(app.workout);

    phone.setOnline(true);
    app.sync.request();
    const statusOf = ({ db }: Awaited<ReturnType<typeof createPhone>>) =>
      db.select().from(sessions).all()[0]?.status;
    // The phone hears of the end and stops the workout by itself, without asking anything.
    await until(() => app.workout.view() === null);
    expect(statusOf(phone)).toBe('finished');
    await reached(app, tablet, () => second.db.select().from(sets).all().length === 2);
    await until(() => totalOf(second) === totalOf(phone));
    expect(statusOf(second)).toBe('finished');
    expect(totalOf(phone)).toBeGreaterThan(0);
    tablet.close();
    app.close();
  });
});
