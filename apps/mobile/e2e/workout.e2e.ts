import { createApi } from '@forma/api';

import { openAccountScope, type AccountScope } from '@/composition/AccountScope';
import { ok } from '@/core/domain/Result';
import { AuthSession, createApiAccountGateway, createSignIn } from '@/features/account';
import { createFakeStore } from '@/features/account/testing/fakes';
import type { WorkoutStore } from '@/features/workout';
import type { Key } from '@/features/workout/domain/setDraft';
import type { PlannedDay } from '@/features/workout/domain/overview';
import { badges, sessions, sets } from '@/platform/db/schema/training';
import { outbox } from '@/platform/db/schema/sync';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';
import { phoneTimers } from '@/platform/timers/phoneTimers';

import { nodeFetch } from './nodeFetch';
import { uuid } from './samples';

const API = process.env['FORMA_E2E_API'] ?? '';
const APPLE = process.env['FORMA_E2E_APPLE'] ?? '';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: {} }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-crypto', () => ({}));
jest.mock('@react-native-community/netinfo', () => ({}));

const running: (() => void)[] = [];
const person = `workout-${uuid()}`;

async function signIn() {
  const anonymous = createApi({ baseUrl: API, accessToken: () => undefined, fetch: nodeFetch });
  const gateway = createApiAccountGateway(anonymous);
  const apple = {
    async request() {
      const nonce = uuid();
      const url = `${APPLE}/identity?nonce=${nonce}&sub=${person}`;
      const identityToken = await nodeFetch(new Request(url)).then((answer) => answer.text());
      return ok({ identityToken, authorizationCode: person, nonce, fullName: 'Ada' });
    },
  };
  const session = new AuthSession(createFakeStore().store, gateway);
  const result = await createSignIn({ apple, gateway })();
  if (!result.ok) throw new Error(result.error);
  session.start(result.value);
  return { session, userId: result.value.account.userId };
}

async function createPhone() {
  const { session, userId } = await signIn();
  const { db } = createLocalDatabase(Date.now());
  let isOnline = true;
  /** Every launch of the app works on the same file. */
  const launch = () => {
    let isAlive = true;
    const scope = openAccountScope(userId, {
      session,
      clock: { now: () => new Date() },
      ids: { next: uuid },
      baseUrl: API,
      open: () => ({ db, close: () => undefined, erase: () => undefined }),
      send: (request) =>
        isOnline ? nodeFetch(request) : Promise.reject(new TypeError('Airplane mode')),
      timers: {
        ...phoneTimers,
        after: (milliseconds, work) => phoneTimers.after(milliseconds, () => isAlive && work()),
      },
      watch: () => () => undefined,
      onCrash: (error) => {
        throw error;
      },
    });
    /** Nobody says goodbye to a killed app: no flush, no close, nothing runs any more. */
    const kill = () => {
      isAlive = false;
      scope.sync.stop();
    };
    running.push(kill);
    return { ...scope, kill };
  };
  const setOnline = (next: boolean) => {
    isOnline = next;
  };
  return { db, userId, launch, setOnline };
}

async function until(isTrue: () => boolean): Promise<void> {
  for (let attempt = 0; attempt < 200 && !isTrue(); attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  expect(isTrue()).toBe(true);
}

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

/** Until what one phone has sent is on the other one. */
async function reached(from: AccountScope, to: AccountScope, check: () => boolean) {
  await until(() => from.local.db.select().from(outbox).all().length === 0);
  to.sync.request();
  await until(check);
}

describe('a whole workout', () => {
  // A failed test leaves apps that would try to reach the server for ever.
  afterEach(() => running.forEach((kill) => kill()));

  it('is done offline, survives a killed app and reaches the second phone', async () => {
    const phone = await createPhone();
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

    const second = await createPhone();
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
});
