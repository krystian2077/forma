import { outbox } from '@/platform/db/schema/sync';

import type { setUp } from '../testing/setUpWorkout';
import { MINUTE, START, started } from '../testing/setUpWorkout';

describe('a killed app', () => {
  const SCRIPT: ((world: ReturnType<typeof setUp>) => void)[] = [
    ({ type }) => type('4'),
    ({ type }) => type('5,5'),
    ({ store }) => void store.primary(),
    ({ type }) => type('12'),
    ({ store }) => void store.primary(),
    ({ store }) => store.addWarmup(),
    ({ type }) => type('20'),
    ({ store }) => store.edit({ isWarmup: false, position: 0 }),
    ({ type }) => type('50'),
    ({ store }) => void store.primary(),
    ({ store }) => store.addSet(),
    ({ store }) => store.go(1),
    ({ type }) => type('17,5'),
    ({ store }) => store.focus('right.kg'),
    ({ type }) => type('18'),
    ({ store }) => store.skip(),
    ({ type }) => type('9'),
    ({ store }) => void store.primary(),
  ];

  it.each(SCRIPT.map((_, index) => index + 1))('comes back exactly after %s steps', (count) => {
    const world = started();
    SCRIPT.slice(0, count).forEach((step) => step(world));
    const { canUndo, ...before } = world.store.view() ?? { canUndo: false };
    const { canUndo: _gone, ...after } = world.createStore().view() ?? { canUndo: false };
    expect(after).toEqual(before);
    expect(canUndo).toBe(false);
  });

  // Killed right after the touch, before anything that was put off.
  it('writes what still waits when the account is closed, and nothing afterwards', () => {
    const { type, store, createStore, repository, neverLater } = started();
    neverLater();
    type('45');
    store.close();
    const keep = jest.spyOn(repository, 'keepProgress');
    type('6');
    store.close();
    expect(keep).not.toHaveBeenCalled();
    expect(createStore().view()?.draft?.cells['both.kg']).toBe('45');
  });

  it('keeps the last digit when the workout is read again in the middle of typing', () => {
    const { type, store, neverLater } = started();
    neverLater();
    type('45');
    store.reload();
    expect(store.view()?.draft?.cells['both.kg']).toBe('45');
  });

  it('never finds old numbers in the next set', () => {
    const { type, store, createStore, neverLater } = started();
    type('45');
    store.primary();
    type('12');
    neverLater();
    store.primary();
    const again = createStore().view();
    expect(again?.rows.map(({ state }) => state)).toEqual(['saved', 'active']);
    expect(again?.draft?.cells).toEqual({ 'both.kg': '', 'both.reps': '' });
  });

  it('never has a set without the progress that belongs to it', () => {
    const { type, store, createStore, storedSets, db } = started();
    type('45');
    store.primary();
    type('12');
    db.run(
      "CREATE TRIGGER full BEFORE UPDATE ON workout_progress BEGIN SELECT RAISE(ABORT, 'disk'); END",
    );
    expect(() => store.primary()).toThrow();
    expect(storedSets()).toEqual([]);
    // The screen still shows what can be saved again.
    expect(store.view()?.draft?.cells).toEqual({ 'both.kg': '45', 'both.reps': '12' });
    db.run('DROP TRIGGER full');
    expect(createStore().view()?.step).toEqual({ kind: 'save' });
  });

  it('can go on as if nothing happened', () => {
    const { save, type, createStore, storedSets } = started();
    save('45', '12');
    type('47,5');
    const again = createStore();
    again.primary();
    again.press('1');
    again.press('0');
    again.primary();
    expect(storedSets().map(({ weight_g, reps }) => [weight_g, reps])).toEqual([
      [45_000, 12],
      [47_500, 10],
    ]);
  });

  it('comes back also without the local progress', () => {
    const { save, createStore, db, rows } = started();
    save('45', '12');
    db.run('DELETE FROM workout_progress');
    expect(rows(createStore())).toEqual(['1 saved', '2 active']);
  });

  it('comes back also with progress nobody can read', () => {
    const { createStore, db } = started();
    db.run(`UPDATE workout_progress SET data = '{"exercises": 5}'`);
    expect(createStore().view()?.rows).toHaveLength(2);
  });
});

describe('data', () => {
  it('of the unfinished set never leaves the phone', () => {
    const { type, db } = started();
    const before = db.select().from(outbox).all().length;
    type('45');
    expect(db.select().from(outbox).all()).toHaveLength(before);
  });

  it('is written once for several keys within one frame', () => {
    const { type, repository, later } = started();
    const work: (() => void)[] = [];
    later((one) => work.push(one));
    const keep = jest.spyOn(repository, 'keepProgress');
    type('45');
    work.forEach((one) => one());
    expect(keep).toHaveBeenCalledTimes(1);
    type('6');
    expect(work).toHaveLength(2);
  });

  it('asks for the last workout once per exercise, not at every key', () => {
    const { store, repository, type } = started();
    const ask = jest.spyOn(repository, 'lastValues');
    type('45');
    store.go(1);
    store.go(0);
    expect(ask.mock.calls.length).toBeLessThanOrEqual(1);
  });

  it('is the same list until something changes', () => {
    const { store, type } = started();
    expect(store.view()).toBe(store.view());
    const before = store.view();
    type('4');
    expect(store.view()).not.toBe(before);
    // Rows that did not change keep their identity, so only one cell is drawn again.
    expect(store.view()?.rows[1]).toBe(before?.rows[1]);
  });

  it('tells about changes until unsubscribed', () => {
    const { store, type } = started();
    const heard = jest.fn();
    const stop = store.subscribe(heard);
    type('4');
    stop();
    type('5');
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('follows a session finished on another phone', () => {
    const { store, local, session } = started();
    const row = session();
    if (!row) throw new Error('no session');
    const { id, updated_at, deleted_at, version, ...payload } = row;
    local.save('sessions', id, { ...payload, status: 'finished' });
    store.reload();
    expect(store.view()).toBeNull();
  });

  it('keeps the latest of two workouts started on two phones', () => {
    const { store, local, session } = started();
    const row = session();
    if (!row) throw new Error('no session');
    const { id, updated_at, deleted_at, version, ...payload } = row;
    local.save('sessions', 'other', { ...payload, started_at: START - MINUTE, name_snapshot: 'X' });
    store.reload();
    expect(store.view()?.name).toBe('Góra');
  });
});
