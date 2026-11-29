import { err, ok } from '@/core/domain/Result';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';
import { outbox } from '@/platform/db/schema/sync';

import { CHECK_EVERY_MS, ContentUpdater, SLICE } from '../application/ContentUpdater';
import type { ContentChanges, ContentGateway, ContentKind } from '../application/ports';
import { data } from '../testing/contentData';
import { createSqliteLibrary } from './sqliteContentStore';

const item = (key: string, version = 1, name = key) => ({
  id: key,
  isRetired: false,
  data: data(key, version, name),
});
const retired = (key: string) => ({ ...item(key), isRetired: true });

const nothing = { version: 0, items: [] };

function setUp(size = 3) {
  const { local, db } = createLocalDatabase();
  const library = createSqliteLibrary(local);
  const server = {
    isOnline: true,
    onAnswer: () => undefined as void,
    exercises: nothing as ContentChanges,
    programs: nothing as ContentChanges,
    asked: [] as string[],
  };
  const bundle = {
    hash: 'one',
    exercises: Array.from({ length: size }, (_, index) => item(`e${index}`)),
  };
  let now = 0;
  let onBreath: () => void = () => undefined;
  const gateway: ContentGateway = {
    versions: async () => {
      server.asked.push('meta');
      server.onAnswer();
      const { exercises, programs } = server;
      return server.isOnline
        ? ok({ exercises: exercises.version, programs: programs.version })
        : err('Unavailable');
    },
    changesSince: async (kind: ContentKind, version) => {
      server.asked.push(`${kind} since ${version}`);
      server.onAnswer();
      return server.isOnline ? ok(server[kind]) : err('Unavailable');
    },
  };
  const createUpdater = () =>
    new ContentUpdater({
      store: library.store,
      gateway,
      bundle: () => ({
        hash: bundle.hash,
        items: (kind) => (kind === 'exercises' ? bundle.exercises : []),
      }),
      breathe: async () => onBreath(),
      now: () => now,
    });
  const names = () =>
    library.exercises
      .all()
      .map(({ namePl }) => namePl)
      .sort();
  return {
    ...library,
    db,
    server,
    bundle,
    createUpdater,
    names,
    setNow: (time: number) => (now = time),
    setOnBreath: (work: () => void) => (onBreath = work),
  };
}

describe('the library on the phone', () => {
  it('is filled from the copy in the app, without a connection', async () => {
    const { createUpdater, names, server, db } = setUp();
    server.isOnline = false;
    await createUpdater().run();
    expect(names()).toEqual(['e0', 'e1', 'e2']);
    expect(db.select().from(outbox).all()).toEqual([]);
  });

  it('unpacks the copy once', async () => {
    const { createUpdater, store } = setUp();
    await createUpdater().run();
    const add = jest.spyOn(store, 'addBundled');
    await createUpdater().run();
    expect(add).not.toHaveBeenCalled();
  });

  it('takes a newer copy with the next version of the app', async () => {
    const { createUpdater, bundle, names } = setUp();
    await createUpdater().run();
    bundle.hash = 'two';
    bundle.exercises = [item('e0', 2, 'better'), item('e1', 1, 'forgot the version'), item('new')];
    await createUpdater().run();
    expect(names()).toEqual(['better', 'e1', 'e2', 'new']);
  });

  it('never goes back from the server to an older copy', async () => {
    const { createUpdater, bundle, names, server } = setUp(1);
    server.exercises = { version: 5, items: [item('e0', 3, 'from the server')] };
    await createUpdater().run();
    bundle.hash = 'two';
    bundle.exercises = [item('e0', 2, 'from the app')];
    await createUpdater().run();
    expect(names()).toEqual(['from the server']);
  });

  it('does not bring back what the server withdrew, but still finds it for history', async () => {
    const { createUpdater, bundle, names, server, exercises } = setUp(1);
    server.exercises = { version: 5, items: [retired('e0')] };
    await createUpdater().run();
    expect(names()).toEqual([]);
    bundle.hash = 'two';
    bundle.exercises = [item('e0', 2, 'again')];
    await createUpdater().run();
    expect(names()).toEqual([]);
    expect(exercises.find('e0')?.namePl).toBe('again');
    expect(exercises.find('nothing')).toBeNull();
  });

  it('knows what can be done instead, without what was withdrawn', async () => {
    const { createUpdater, bundle, server, exercises } = setUp();
    const substitutes = ['e2', 'nothing', 'e1'];
    bundle.exercises[0] = { ...item('e0'), data: { ...item('e0').data, substitutes } as never };
    server.exercises = { version: 1, items: [retired('e1')] };
    await createUpdater().run();
    expect(exercises.substitutesOf('e0').map(({ key }) => key)).toEqual(['e2']);
    expect(exercises.substitutesOf('unknown')).toEqual([]);
  });

  it('asks only for what changed since the last time', async () => {
    const { createUpdater, server, store } = setUp();
    server.exercises = { version: 5, items: [item('e9')] };
    await createUpdater().run();
    expect(store.version('exercises')).toBe(5);
    await createUpdater().run();
    expect(server.asked).toEqual(['meta', 'exercises since 0', 'meta']);
    server.exercises = { version: 6, items: [] };
    await createUpdater().run();
    expect(server.asked.at(-1)).toBe('exercises since 5');
  });

  it('starts from zero when a restored server knows less', async () => {
    const { createUpdater, server, store } = setUp();
    server.exercises = { version: 5, items: [] };
    await createUpdater().run();
    server.exercises = { version: 2, items: [item('e0', 1, 'restored')] };
    await createUpdater().run();
    expect(server.asked.at(-1)).toBe('exercises since 0');
    expect(store.version('exercises')).toBe(2);
  });

  it('asks the server a few times a day, and again soon after a failure', async () => {
    const { createUpdater, server, setNow } = setUp();
    const updater = createUpdater();
    server.isOnline = false;
    await updater.run();
    server.isOnline = true;
    await updater.run();
    await updater.run();
    expect(server.asked).toHaveLength(2);
    setNow(CHECK_EVERY_MS - 1);
    await updater.run();
    expect(server.asked).toHaveLength(2);
    setNow(CHECK_EVERY_MS);
    await updater.run();
    expect(server.asked).toHaveLength(3);
  });

  it('runs once for two calls at the same time', async () => {
    const { createUpdater, server } = setUp();
    const updater = createUpdater();
    await Promise.all([updater.run(), updater.run()]);
    expect(server.asked).toHaveLength(1);
  });

  it('tells about changes and keeps the same list otherwise', async () => {
    const { createUpdater, exercises } = setUp();
    const heard = jest.fn();
    const stop = exercises.subscribe(heard);
    await createUpdater().run();
    expect(heard).toHaveBeenCalled();
    expect(exercises.all()).toBe(exercises.all());
    stop();
    heard.mockClear();
    expect(heard).not.toHaveBeenCalled();
  });

  it.each(['unpacking', 'downloading'])('resumes after being stopped while %s', async (when) => {
    const { createUpdater, names, server, setOnBreath, bundle, store } = setUp(2 * SLICE);
    server.exercises = {
      version: 5,
      items: Array.from({ length: 2 * SLICE }, (_, index) => item(`s${index}`)),
    };
    const updater = createUpdater();
    let breaths = 0;
    setOnBreath(() => {
      breaths += 1;
      if (breaths === (when === 'unpacking' ? 1 : 3)) updater.stop();
    });
    await updater.run();
    expect(store.version('exercises')).toBe(0);
    expect(store.bundle('exercises')).toBe(when === 'unpacking' ? '' : bundle.hash);
    if (when === 'unpacking') expect(server.asked).toEqual([]);
    await createUpdater().run();
    expect(names()).toHaveLength(4 * SLICE);
    expect(store.version('exercises')).toBe(5);
  });

  // The account may be closed at any moment, and its database with it.
  it.each([0, 1, 2, 3])('never touches the store after a stop at moment %s', async (moment) => {
    const { createUpdater, server, store, setOnBreath, bundle } = setUp(SLICE);
    bundle.exercises = bundle.exercises.slice(0, SLICE);
    server.exercises = { version: 5, items: [item('late')] };
    server.programs = { version: 5, items: [item('late')] };
    const updater = createUpdater();
    let isStopped = false;
    let reached = -1;
    const maybeStop = () => {
      reached += 1;
      if (reached !== moment) return;
      updater.stop();
      isStopped = true;
    };
    const touched: string[] = [];
    for (const name of Object.keys(store) as (keyof typeof store)[]) {
      const original = store[name] as (...args: unknown[]) => unknown;
      Object.assign(store, {
        [name]: (...args: unknown[]) => {
          if (isStopped) touched.push(name);
          return original(...args);
        },
      });
    }
    setOnBreath(maybeStop);
    server.onAnswer = maybeStop;
    await updater.run();
    expect(isStopped).toBe(true);
    expect(touched).toEqual([]);
  });

  it('touches nothing when stopped while the server was answering', async () => {
    const { createUpdater, server, store } = setUp();
    server.exercises = { version: 5, items: [item('late')] };
    const updater = createUpdater();
    const running = updater.run();
    const apply = jest.spyOn(store, 'apply');
    updater.stop();
    await running;
    expect(apply).not.toHaveBeenCalled();
  });
});
