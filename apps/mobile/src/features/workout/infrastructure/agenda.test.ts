import { plans } from '@/platform/db/schema/plan';

import { MINUTE, setUp, started } from '../testing/setUpWorkout';
import { createAgenda } from './agenda';

const setUpAgenda = (world = setUp()) => {
  let contentChanged: () => void = () => undefined;
  const agenda = createAgenda({
    local: world.local,
    repository: world.repository,
    onContent: (listener) => {
      contentChanged = listener;
    },
  });
  return { ...world, agenda, contentChanged: () => contentChanged() };
};

describe('the agenda', () => {
  it('has the plan and what was done, and stays the same object until something changes', () => {
    const { agenda } = setUpAgenda();
    expect(agenda.get().days).toHaveLength(1);
    expect(agenda.get().sessions).toEqual([]);
    expect(agenda.get()).toBe(agenda.get());
  });

  it('follows a finished workout', () => {
    const { agenda, save, store, advance } = setUpAgenda(started());
    const heard = jest.fn();
    agenda.subscribe(heard);
    save('45', '12');
    advance(MINUTE);
    store.finish();
    expect(agenda.get().sessions).toHaveLength(1);
    expect(heard).toHaveBeenCalled();
  });

  it('follows a plan that came from the server', () => {
    const { agenda, local } = setUpAgenda();
    local.remove('plan_days', 'day');
    expect(agenda.get().days).toEqual([]);
  });

  it('knows since when the plan is used', () => {
    const world = setUp();
    world.db.update(plans).set({ start_date: '2026-11-25' }).run();
    expect(setUpAgenda(world).agenda.get().days[0]?.since).toBe('2026-11-25');
  });

  it('follows names that arrive with the content', () => {
    const { agenda, contentChanged } = setUpAgenda();
    const before = agenda.get();
    contentChanged();
    expect(agenda.get()).not.toBe(before);
  });

  it('is not disturbed by a saved set', () => {
    const { agenda, save } = setUpAgenda(started());
    const before = agenda.get();
    const heard = jest.fn();
    agenda.subscribe(heard);
    save('45', '12');
    expect(agenda.get().days).toEqual(before.days);
    expect(agenda.get().days).toBe(before.days);
  });

  it('can be left', () => {
    const { agenda, local } = setUpAgenda();
    const heard = jest.fn();
    agenda.subscribe(heard)();
    local.remove('plan_days', 'day');
    expect(heard).not.toHaveBeenCalled();
  });
});

describe('the event of a saved set', () => {
  it('tells what was saved and how long to rest', () => {
    const { store, save } = started([{ key: 'row', sets: 1, rest: 90 }, { key: 'pull' }]);
    const heard: unknown[] = [];
    const stop = store.onSaved((event) => heard.push(event));
    save('45', '12');
    expect(heard).toEqual([
      { isWarmup: false, isExerciseDone: true, rest: 90, isCompound: false, isRoundOpen: false },
    ]);
    stop();
    store.go(1);
    save('40', '10');
    expect(heard).toHaveLength(1);
  });

  it('has no rest when the plan does not say', () => {
    const { store, save } = started([{ key: 'row' }]);
    const heard: unknown[] = [];
    store.onSaved((event) => heard.push(event));
    store.addWarmup();
    save('20', '10');
    expect(heard).toEqual([
      { isWarmup: true, isExerciseDone: false, rest: null, isCompound: false, isRoundOpen: false },
    ]);
  });

  it('does not happen for a correction', () => {
    const { store, save } = started();
    save('45', '12');
    const heard = jest.fn();
    store.onSaved(heard);
    store.edit({ isWarmup: false, position: 0 });
    store.primary();
    expect(heard).not.toHaveBeenCalled();
  });
});
