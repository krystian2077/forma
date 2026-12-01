import { sessionExercises } from '@/platform/db/schema/training';

import { addExercise } from '../testing/createPlan';
import { MINUTE, started } from '../testing/setUpWorkout';

describe('moving between exercises', () => {
  it('keeps what was typed in each', () => {
    const { store, type } = started();
    type('45');
    store.go(1);
    expect(store.view()?.draft?.cells['left.kg']).toBe('');
    store.go(0);
    expect(store.view()?.draft?.cells['both.kg']).toBe('45');
  });

  it('does not leave the workout', () => {
    const { store } = started();
    store.go(-1);
    expect(store.view()?.index).toBe(0);
    store.go(3);
    expect(store.view()?.index).toBe(0);
  });

  it('offers the next exercise that is not done', () => {
    const { store, save } = started();
    expect(store.next()).toBe(1);
    store.go(1);
    store.skip();
    store.go(0);
    expect(store.next()).toBe(2);
    store.go(2);
    expect(store.next()).toBeNull();
    store.go(0);
    save('45', '12');
    save('45', '12');
    store.go(2);
    expect(store.view()?.nextName).toBeNull();
  });

  it('shows how far every exercise is', () => {
    const { store, save } = started();
    save('45', '12');
    save('45', '12');
    store.go(1);
    expect(store.view()?.progress).toEqual(['done', 'current', 'open']);
  });
});

describe('skipping', () => {
  it('is stored and goes on; a skipped exercise can be taken up again', () => {
    const { store, createStore } = started();
    store.skip();
    expect(store.view()?.index).toBe(1);
    expect(createStore().view()?.progress[0]).toBe('done');
    store.go(0);
    store.unskip();
    expect(store.view()?.exercise.isSkipped).toBe(false);
    expect(store.next()).toBe(1);
  });
});

describe('after a break', () => {
  it('the shortcut offers less, and the history keeps what was done', () => {
    const world = started();
    world.save('50', '12');
    world.store.finish();
    world.setLighter(15);
    world.store.start('day');
    expect(world.store.view()?.repeat?.values).toEqual({ both: { grams: 42_500, reps: 12 } });
    expect(world.storedSets()[0]).toMatchObject({ weight_g: 50_000 });
    expect(world.store.view()?.draft?.cells).toEqual({ 'both.kg': '', 'both.reps': '' });
  });

  it('a set of this workout is repeated as it was', () => {
    const world = started();
    world.save('50', '12');
    world.store.finish();
    world.setLighter(15);
    world.store.start('day');
    world.save('47,5', '10');
    expect(world.store.view()?.repeat?.values).toEqual({ both: { grams: 47_500, reps: 10 } });
  });
});

describe('the shortcut', () => {
  it('repeats the previous set', () => {
    const { store, save, storedSets } = started();
    save('45', '12');
    expect(store.view()?.repeat).toMatchObject({ kind: 'set', number: 1 });
    store.useRepeat();
    expect(store.view()?.draft?.cells).toEqual({ 'both.kg': '45', 'both.reps': '12' });
    store.primary();
    expect(storedSets()).toHaveLength(2);
  });

  it('offers the first working set of the last finished workout', () => {
    const { store, save, advance, rows } = started();
    store.addWarmup();
    save('20', '10');
    save('45', '12');
    save('50', '8');
    store.finish();
    advance(7 * 24 * 60 * MINUTE);
    store.start('day');
    expect(rows()).toEqual(['1 active', '2 future']);
    expect(store.view()?.repeat).toEqual({
      kind: 'last',
      values: { both: { grams: 45_000, reps: 12 } },
    });
  });

  it('ignores a discarded workout and a deleted set', () => {
    const { store, save, advance } = started();
    save('45', '12');
    store.discard();
    advance(MINUTE);
    store.start('day');
    expect(store.view()?.repeat).toBeNull();
    save('30', '10');
    save('35', '8');
    store.remove({ isWarmup: false, position: 0 });
    store.finish();
    advance(MINUTE);
    store.start('day');
    expect(store.view()?.repeat).toMatchObject({ values: { both: { grams: 35_000 } } });
  });

  it('copies both sides', () => {
    const { store, type, advance } = started();
    store.go(1);
    for (const text of ['20', '10', '17,5', '9']) {
      type(text);
      store.primary();
    }
    store.finish();
    advance(MINUTE);
    store.start('day');
    store.go(1);
    store.useRepeat();
    expect(store.view()?.draft?.cells).toEqual({
      'left.kg': '20',
      'left.reps': '10',
      'right.kg': '17,5',
      'right.reps': '9',
    });
  });

  it('does nothing when there is nothing to repeat', () => {
    const { store } = started();
    store.useRepeat();
    expect(store.view()?.draft?.cells).toEqual({ 'both.kg': '', 'both.reps': '' });
  });
});

describe('swapping an exercise', () => {
  it('replaces it, remembers what it was and starts empty', () => {
    const { store, type, createStore, db, ...phone } = started();
    addExercise({ ...phone, db } as never, { key: 'row', shortName: 'Wiosłowanie' });
    type('45');
    expect(store.swap('row')).toBe(true);
    expect(store.view()).toMatchObject({
      exercise: { name: 'Wiosłowanie', plannedSets: 2, reps: [8, 12] },
      draft: { cells: { 'both.kg': '', 'both.reps': '' } },
    });
    expect(createStore().view()?.exercise.name).toBe('Wiosłowanie');
    const row = db.select().from(sessionExercises).all()[0];
    expect(row).toMatchObject({ exercise_id: 'row', swapped_from_id: 'pulldown' });
  });

  it('remembers the first exercise after two swaps', () => {
    const { store, db, ...phone } = started();
    for (const key of ['row', 'pull']) addExercise({ ...phone, db } as never, { key });
    store.swap('row');
    store.swap('pull');
    expect(db.select().from(sessionExercises).all()[0]?.swapped_from_id).toBe('pulldown');
  });

  it('takes the kind of set of the new exercise', () => {
    const { store, db, ...phone } = started();
    addExercise({ ...phone, db } as never, { key: 'lunge', isUnilateral: true });
    store.swap('lunge');
    expect(store.view()?.exercise.shape).toEqual({ kind: 'weight_reps', isUnilateral: true });
  });

  it('takes over reps only as well', () => {
    const { store, db, ...phone } = started();
    addExercise({ ...phone, db } as never, { key: 'dead_bug', setType: 'reps_only' });
    store.swap('dead_bug');
    expect(store.view()?.exercise.shape?.kind).toBe('reps_only');
  });

  it('forgets that the plan did the old exercise one side at a time', () => {
    const plan = [{ key: 'squat', isUnilateral: true }];
    const { store, db, ...phone } = started(plan);
    addExercise({ ...phone, db } as never, { key: 'leg_press' });
    store.swap('leg_press');
    expect(store.view()?.exercise.shape?.isUnilateral).toBe(false);
  });

  it('after the first set the other exercise comes next, and the set stays where it was done', () => {
    const { store, save, db, ...phone } = started();
    addExercise({ ...phone, db } as never, { key: 'row' });
    save('45', '12');
    expect(store.swap('row')).toBe(true);
    expect(store.view()?.exercise).toMatchObject({ exerciseId: 'row', saved: [] });
    const rows = db.select().from(sessionExercises).all();
    expect(rows.find(({ exercise_id }) => exercise_id === 'pulldown')?.skipped).toBe(true);
    expect(phone.storedSets()).toHaveLength(1);
    expect(store.finish()).toBe('finished');
  });

  it('is refused for an exercise nobody knows', () => {
    expect(started().store.swap('nothing')).toBe(false);
  });
});
