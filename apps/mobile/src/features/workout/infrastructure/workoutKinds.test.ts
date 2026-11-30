import { workoutProgress } from '@/platform/db/schema/workout';

import { CorrectionStore } from '../application/CorrectionStore';
import type { Key } from '../domain/setDraft';
import { started } from '../testing/setUpWorkout';
import { createSqliteCorrection } from './sqliteCorrection';

const SECOND = 1000;
const pullUps = () =>
  started([{ key: 'pull-up', setType: 'bodyweight', sets: 3 }, { key: 'pulldown' }]);
const plank = () => started([{ key: 'plank', setType: 'time', sets: 2 }, { key: 'pulldown' }]);
const cells = ({ store }: ReturnType<typeof pullUps>) => store.view()?.draft?.cells;

describe('the body weight', () => {
  it('is counted alone until one says otherwise', () => {
    const world = pullUps();
    expect(cells(world)).toEqual({ 'both.reps': '' });
    world.type('8');
    expect(world.store.primary()).toMatchObject({ kind: 'saved' });
    expect(world.storedSets()).toMatchObject([
      { reps: 8, weight_g: null, added_weight_g: null, assist_g: null, duration_s: null },
    ]);
    expect(world.session()?.total_volume_g).toBe(0);
  });

  it('with something more: the kilograms count', () => {
    const world = pullUps();
    world.store.kinds.setLoad('added');
    world.save('10', '8');
    expect(world.storedSets()).toMatchObject([{ reps: 8, weight_g: null, added_weight_g: 10_000 }]);
    expect(world.session()?.total_volume_g).toBe(80_000);
  });

  it('with a band: the kilograms help and do not count', () => {
    const world = pullUps();
    world.store.kinds.setLoad('band');
    world.save('15', '8');
    expect(world.storedSets()).toMatchObject([{ added_weight_g: null, assist_g: 15_000 }]);
    expect(world.session()?.total_volume_g).toBe(0);
  });

  it('keeps what was typed, as far as it has a place', () => {
    const world = pullUps();
    world.type('8');
    world.store.kinds.setLoad('added');
    expect(cells(world)).toEqual({ 'both.kg': '', 'both.reps': '8' });
    world.type('10');
    world.store.kinds.setLoad('band');
    expect(cells(world)).toEqual({ 'both.kg': '10', 'both.reps': '8' });
    world.store.kinds.setLoad('none');
    expect(cells(world)).toEqual({ 'both.reps': '8' });
  });

  it('goes on as the last set was done, also after the app was killed', () => {
    const world = pullUps();
    world.store.kinds.setLoad('added');
    world.save('10', '8');
    expect(world.createStore().view()?.exercise.shape).toMatchObject({ load: 'added' });
    expect(world.createStore().view()?.rows[0]?.values).toEqual({
      both: { grams: 10_000, reps: 8, load: 'added' },
    });
  });

  it.each(['added', 'band'] as const)('on a phone that knows only the sets: %s', (load) => {
    const world = pullUps();
    world.store.kinds.setLoad(load);
    world.save('10', '8');
    world.db.delete(workoutProgress).run();
    const view = world.createStore().view();
    expect(view?.exercise.shape).toMatchObject({ load });
    expect(view?.rows[0]?.values).toEqual({ both: { grams: 10_000, reps: 8, load } });
  });

  it('a set is corrected the way it was done', () => {
    const world = pullUps();
    world.store.kinds.setLoad('added');
    world.save('10', '8');
    world.store.kinds.setLoad('none');
    const [row] = world.store.view()?.rows ?? [];
    if (row) world.store.edit(row.slot);
    expect(cells(world)).toEqual({ 'both.kg': '10', 'both.reps': '8' });
    world.type('12,5');
    world.store.primary();
    expect(world.storedSets()).toMatchObject([{ reps: 8, added_weight_g: 12_500 }]);
  });

  it('the shortcut brings its own kind', () => {
    const world = pullUps();
    world.store.kinds.setLoad('band');
    world.save('15', '8');
    world.store.kinds.setLoad('none');
    world.store.useRepeat();
    expect(cells(world)).toEqual({ 'both.kg': '15', 'both.reps': '8' });
    world.store.primary();
    expect(world.storedSets()).toHaveLength(2);
    expect(world.storedSets()[1]).toMatchObject({ assist_g: 15_000 });
  });

  it('is nothing for an exercise with a weight of its own', () => {
    const { store } = pullUps();
    store.go(1);
    const before = store.view();
    store.kinds.setLoad('band');
    expect(store.view()?.draft).toEqual(before?.draft);
    expect(store.view()?.exercise.shape).toEqual({ kind: 'weight_reps', isUnilateral: false });
  });

  it('the same shape stays the same object while one types', () => {
    const { store, type } = pullUps();
    store.kinds.setLoad('added');
    const before = store.view()?.exercise;
    type('1');
    expect(store.view()?.exercise).toBe(before);
  });
});

describe('a set measured by time', () => {
  it('can be typed', () => {
    const world = plank();
    world.type('130');
    expect(world.store.primary()).toMatchObject({ kind: 'saved', isExerciseDone: false });
    expect(world.storedSets()).toMatchObject([{ duration_s: 90, reps: null, weight_g: null }]);
    expect(world.session()).toMatchObject({ total_sets: 1, total_volume_g: 0 });
  });

  it('can be measured', () => {
    const world = plank();
    expect(world.store.view()?.timing).toBeNull();
    world.store.kinds.startTiming();
    expect(world.store.view()?.timing).toEqual(expect.any(Number));
    world.advance(63 * SECOND);
    expect(world.store.kinds.stopTiming()).toMatchObject({ kind: 'saved' });
    expect(world.storedSets()).toMatchObject([{ duration_s: 63 }]);
    expect(world.store.view()?.timing).toBeNull();
  });

  it('goes on while the app is gone', () => {
    const world = plank();
    world.store.kinds.startTiming();
    world.advance(20 * SECOND);
    const again = world.createStore();
    world.advance(10 * SECOND);
    expect(again.kinds.stopTiming()).toMatchObject({ kind: 'saved' });
    expect(world.storedSets()).toMatchObject([{ duration_s: 30 }]);
  });

  it('is at least a second and at most what the clock shows', () => {
    const world = plank();
    world.store.kinds.startTiming();
    world.store.kinds.stopTiming();
    world.store.kinds.startTiming();
    world.advance(5 * 3_600_000);
    world.store.kinds.stopTiming();
    expect(world.storedSets().map(({ duration_s }) => duration_s)).toEqual([1, 5999]);
  });

  it('stops nothing that was not begun', () => {
    const world = plank();
    expect(world.store.kinds.stopTiming()).toEqual({ kind: 'none' });
    expect(world.storedSets()).toEqual([]);
  });

  it('repeats the last one', () => {
    const world = plank();
    world.type('45');
    world.store.primary();
    world.store.useRepeat();
    expect(world.store.view()?.draft?.cells).toEqual({ 'both.time': '45' });
  });
});

it('cardio keeps the time and the distance', () => {
  const world = started([{ key: 'treadmill', setType: 'cardio', sets: 1 }, { key: 'pulldown' }]);
  world.type('2000');
  expect(world.store.primary()).toEqual({ kind: 'moved' });
  world.type('2,6');
  expect(world.store.primary()).toMatchObject({ kind: 'saved', isExerciseDone: true });
  expect(world.storedSets()).toMatchObject([{ duration_s: 1200, distance_m: 2600, reps: null }]);
});

describe('correcting', () => {
  function correct(world: ReturnType<typeof pullUps>) {
    world.advance(60 * SECOND);
    world.store.finish();
    let count = 0;
    const ids = { next: () => `new-${(count += 1)}` };
    const repository = createSqliteCorrection(world.local, ids);
    const store = new CorrectionStore({ repository, ids, onCorrected: () => undefined });
    store.open(world.session()?.id ?? '');
    const exercise = store.view()?.exercises[0];
    const touch = (cell: 'both.kg' | 'both.time') =>
      store.touch({ exercise: exercise?.key ?? '', set: exercise?.sets[0]?.key ?? '', cell });
    const type = (text: string) => [...text].forEach((key) => store.press(key as Key));
    return { store, exercise, touch, type };
  }

  it('an added weight stays an added weight', () => {
    const world = pullUps();
    world.store.kinds.setLoad('added');
    world.save('10', '8');
    const { store, touch, type } = correct(world);
    touch('both.kg');
    type('15');
    expect(store.save()).toBeTruthy();
    expect(world.storedSets()).toMatchObject([{ added_weight_g: 15_000, weight_g: null, reps: 8 }]);
    expect(world.session()?.total_volume_g).toBe(120_000);
  });

  it('a time stays a time', () => {
    const world = plank();
    world.type('45');
    world.store.primary();
    const { store, touch, type } = correct(world);
    touch('both.time');
    type('100');
    store.save();
    expect(world.storedSets()).toMatchObject([{ duration_s: 60, reps: null }]);
  });

  it('sets done in different ways are only looked at, and survive', () => {
    const world = pullUps();
    world.store.kinds.setLoad('added');
    world.save('10', '8');
    world.store.kinds.setLoad('band');
    world.save('15', '6');
    const { store, exercise } = correct(world);
    expect(exercise?.shape).toBeNull();
    store.lengthen(5);
    store.save();
    expect(world.storedSets()).toMatchObject([
      { added_weight_g: 10_000, reps: 8 },
      { assist_g: 15_000, reps: 6 },
    ]);
  });
});
