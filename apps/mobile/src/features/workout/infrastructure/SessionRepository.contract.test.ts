import { createId } from '@/core/domain/Id';
import { LocalDate } from '@/core/domain/LocalDate';
import { Reps } from '@/core/domain/Reps';
import { Weight } from '@/core/domain/Weight';
import { outbox } from '@/platform/db/schema/sync';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';

import type { SessionRepository } from '../application/SessionRepository';
import type { SetEntry } from '../domain/Session';
import { createFakeSessionRepository } from '../testing/createFakeSessionRepository';
import { createSqliteSessionRepository } from './sqliteSessionRepository';

const at = new Date(2026, 10, 29, 18, 0);
const sessionId = createId<'Session'>('session');
const kilograms = (count: number) => {
  const weight = Weight.fromKilograms(count);
  return weight.ok ? weight.value : null;
};
const reps = Reps.of(8);

const session = { id: sessionId, name: 'Góra', date: LocalDate.fromInstant(at), startedAt: at };
const exercise = (id: string, position: number) => ({
  id: createId<'SessionExercise'>(id),
  sessionId,
  exerciseId: createId<'Exercise'>('row'),
  position,
});
const entry = (id: string, changes: Partial<SetEntry> = {}): SetEntry => ({
  id: createId(id),
  sessionExerciseId: createId('first'),
  position: 0,
  side: 'both',
  isWarmup: false,
  weight: kilograms(40),
  addedWeight: null,
  reps: reps.ok ? reps.value : null,
  completedAt: at,
  ...changes,
});

function setUp(create: () => SessionRepository) {
  const repository = create();
  repository.start(session);
  repository.addExercise(exercise('second', 1));
  repository.addExercise(exercise('first', 0));
  const totals = () => {
    const found = repository.find(sessionId);
    return [found?.volume.toKilograms(), found?.sets];
  };
  return { repository, totals };
}

describe.each([
  ['fake', createFakeSessionRepository],
  ['SQLite', () => createSqliteSessionRepository(createLocalDatabase().local)],
])('the session repository: %s', (_, create) => {
  it('finds a started session, active and empty', () => {
    const { repository } = setUp(create);
    expect(repository.find(sessionId)).toEqual({
      ...session,
      status: 'active',
      volume: Weight.zero,
      sets: 0,
    });
    expect(repository.find(createId('other'))).toBeNull();
  });

  it('adds a set together with the totals', () => {
    const { repository, totals } = setUp(create);
    repository.saveSet(entry('a'));
    expect(totals()).toEqual([320, 1]);
    expect(repository.setsOf(sessionId)).toMatchObject([entry('a')]);
  });

  it('corrects a set instead of adding another', () => {
    const { repository, totals } = setUp(create);
    repository.saveSet(entry('a'));
    repository.saveSet(entry('a', { weight: null, addedWeight: kilograms(5) }));
    expect(totals()).toEqual([40, 1]);
  });

  it('lists sets by exercise, position and side', () => {
    const { repository } = setUp(create);
    const second = createId<'SessionExercise'>('second');
    repository.saveSet(entry('d', { sessionExerciseId: second }));
    repository.saveSet(entry('c', { position: 1, side: 'right' }));
    repository.saveSet(entry('b', { position: 1, side: 'left' }));
    repository.saveSet(entry('a'));
    expect(repository.setsOf(sessionId).map(({ id }) => id)).toEqual(['a', 'b', 'c', 'd']);
    expect(repository.setsOf(createId('other'))).toEqual([]);
  });

  it('refuses a set or an exercise without a session', () => {
    const { repository } = setUp(create);
    const orphan = entry('a', { sessionExerciseId: createId('nowhere') });
    expect(() => repository.saveSet(orphan)).toThrow();
    const sessionless = { ...exercise('x', 0), sessionId: createId<'Session'>('nowhere') };
    expect(() => repository.addExercise(sessionless)).toThrow();
    expect(repository.setsOf(sessionId)).toEqual([]);
  });
});

describe('the SQLite session repository', () => {
  it('saves the set and the totals in one transaction', () => {
    const { local, db } = createLocalDatabase();
    const { repository } = setUp(() => createSqliteSessionRepository(local));
    const commits: string[][] = [];
    local.subscribe((tables) => commits.push([...tables].sort()));
    repository.saveSet(entry('a'));
    expect(commits).toEqual([['sessions', 'sets']]);
    expect(db.select().from(outbox).all()).toHaveLength(4);
  });

  it('keeps neither when saving the totals fails', () => {
    const { local, db } = createLocalDatabase();
    const { repository, totals } = setUp(() => createSqliteSessionRepository(local));
    db.run("CREATE TRIGGER fail BEFORE UPDATE ON sessions BEGIN SELECT RAISE(ABORT, 'no'); END");
    expect(() => repository.saveSet(entry('a'))).toThrow();
    expect(repository.setsOf(sessionId)).toEqual([]);
    expect(totals()).toEqual([0, 0]);
  });
});
