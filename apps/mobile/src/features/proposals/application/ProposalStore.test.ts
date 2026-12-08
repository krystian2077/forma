import { facts as factsOf, item, session } from '../domain/testing/facts';
import { ProposalStore, type Answer, type ProposalRepository } from './ProposalStore';

const DAY = 86_400_000;
/** Wednesday, 9 December 2026, at noon. */
const WEDNESDAY = new Date(2026, 11, 9, 12).getTime();

function fakeRepository(): ProposalRepository {
  let answers: Answer[] = [];
  let ids = 0;
  const listeners = new Set<() => void>();
  return {
    all: () => answers,
    keep(answer) {
      answers = [...answers, { ...answer, id: String((ids += 1)) }];
      listeners.forEach((listener) => listener());
    },
    remove(id) {
      answers = answers.filter((one) => one.id !== id);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

/** Three exercises that got weaker in the last two weeks. */
const flat = (exerciseId: string) =>
  item({
    itemId: exerciseId,
    exerciseId,
    sessions: [29, 22, 15, 8, 1].map((daysAgo) => session(daysAgo, daysAgo > 14 ? 44 : 42)),
  });

function setUp() {
  let now = WEDNESDAY;
  const plan = { addSets: jest.fn(), replace: jest.fn(), bringBack: jest.fn() };
  const store = new ProposalStore({
    repository: fakeRepository(),
    plan,
    facts: () => factsOf({ items: [flat('a'), flat('b'), flat('c')], planDays: 30 }),
    lastDone: () => null,
    now: () => now,
  });
  return { store, plan, laterBy: (days: number) => (now += days * DAY) };
}

describe('a lighter week', () => {
  it('starts on the Monday after it was accepted and lasts seven days', () => {
    const { store, laterBy } = setUp();
    const [deload] = store.open();
    expect(deload?.kind).toBe('deload');
    expect(deload && store.accept(deload)).toBe(true);
    expect(store.isLighterWeek()).toBe(false);
    laterBy(5);
    expect(store.isLighterWeek()).toBe(true);
    laterBy(6);
    expect(store.isLighterWeek()).toBe(true);
    laterBy(1);
    expect(store.isLighterWeek()).toBe(false);
  });

  it('does not touch the plan, and is gone when taken back', () => {
    const { store, plan, laterBy } = setUp();
    const [deload] = store.open();
    if (!deload) throw new Error('no proposal');
    store.accept(deload);
    store.undo(deload.key);
    laterBy(5);
    expect(store.isLighterWeek()).toBe(false);
    expect(plan.bringBack).not.toHaveBeenCalled();
    expect(store.open().map(({ kind }) => kind)).toEqual(['deload']);
  });

  it('can end early, and is not proposed again for these four weeks', () => {
    const { store, laterBy } = setUp();
    const [deload] = store.open();
    if (!deload) throw new Error('no proposal');
    store.accept(deload);
    laterBy(6);
    store.endLighterWeek();
    expect(store.isLighterWeek()).toBe(false);
    expect(store.open()).toEqual([]);
  });

  it('keeps proposals quiet while it lasts', () => {
    const { store, laterBy } = setUp();
    const [deload] = store.open();
    if (!deload) throw new Error('no proposal');
    store.accept(deload);
    laterBy(5);
    expect(store.lighterWeek()?.first.toString()).toBe('2026-12-14');
    expect(store.open()).toEqual([]);
  });
});
