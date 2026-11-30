import { outbox } from '@/platform/db/schema/sync';
import { sessionExercises, sessions, sets } from '@/platform/db/schema/training';

import { addExercise } from '../testing/createPlan';
import { setUpCorrection as setUp } from '../testing/setUpCorrection';
import { START } from '../testing/setUpWorkout';

describe('correcting a finished workout', () => {
  it('begins with everything as it was done', () => {
    const { open, correction, exercise } = setUp();
    open();
    expect(correction.view()).toMatchObject({ name: 'Góra', seconds: 47 * 60, active: null });
    expect(exercise(0)).toMatchObject({ name: 'Lat pulldown', isNew: false });
    expect(exercise(0).sets.map(({ draft }) => Object.values(draft.cells))).toEqual([
      ['45', '12'],
      ['45', '11'],
    ]);
    expect(Object.values(exercise(1).sets[0]?.draft.cells ?? {})).toEqual([
      '20',
      '10',
      '22,5',
      '9',
    ]);
    expect(exercise(2)).toMatchObject({ shape: { kind: 'time' }, sets: [] });
  });

  it('is not possible for a running or a missing workout', () => {
    const { store, correction } = setUp();
    expect(correction.open('nothing')).toBe(false);
    store.start('day');
    expect(correction.open(store.view()?.id ?? '')).toBe(false);
    expect(correction.save()).toBe(false);
    expect(correction.press('4')).toBe(false);
  });

  it('writes nothing before "Gotowe", and nothing at all after "Anuluj"', () => {
    const { open, correction, touch, typeIn, alive, db, onCorrected } = setUp();
    const before = { sets: alive(), outbox: db.select().from(outbox).all() };
    open();
    touch(0, 0, 'both.kg');
    typeIn('60');
    correction.removeSet(correction.view()?.exercises[0]?.key ?? '', 'x');
    expect({ sets: alive(), outbox: db.select().from(outbox).all() }).toEqual(before);
    correction.cancel();
    expect(correction.view()).toBeNull();
    expect({ sets: alive(), outbox: db.select().from(outbox).all() }).toEqual(before);
    expect(onCorrected).not.toHaveBeenCalled();
  });

  it('changes a set, the totals and nothing else', () => {
    const { open, correction, touch, typeIn, alive, session, onCorrected } = setUp();
    open();
    touch(0, 0, 'both.kg');
    typeIn('50');
    expect(correction.save()).toBe(true);
    expect(alive()).toEqual(['both 50×12', 'both 45×11', 'left 20×10', 'right 22.5×9']);
    expect(session()).toMatchObject({
      total_volume_g: 50_000 * 12 + 45_000 * 11 + 20_000 * 10 + 22_500 * 9,
      total_sets: 3,
      duration_s: 47 * 60,
      status: 'finished',
    });
    expect(onCorrected).toHaveBeenCalledWith(expect.arrayContaining(['pulldown', 'split']));
    expect(correction.view()).toBeNull();
  });

  it('keeps the time a set was done, and its id', () => {
    const { open, correction, touch, typeIn, storedSets } = setUp();
    const [before] = storedSets();
    open();
    touch(0, 0, 'both.reps');
    typeIn('13');
    correction.save();
    const [after] = storedSets();
    expect(after).toMatchObject({ id: before?.id, completed_at: before?.completed_at, reps: 13 });
  });

  it('corrects one side', () => {
    const { open, correction, touch, typeIn, alive } = setUp();
    open();
    touch(1, 0, 'left.kg');
    typeIn('21');
    correction.save();
    expect(alive()).toContain('left 21×10');
    expect(alive()).toContain('right 22.5×9');
  });

  it('removes a set, with both its sides', () => {
    const { open, correction, exercise, alive, session } = setUp();
    open();
    correction.removeSet(exercise(1).key, exercise(1).sets[0]?.key ?? '');
    correction.save();
    expect(alive()).toEqual(['both 45×12', 'both 45×11']);
    expect(session()?.total_sets).toBe(2);
  });

  it('removes every set of the workout', () => {
    const { open, correction, exercise, alive, session } = setUp();
    open();
    for (const index of [0, 1]) {
      for (const { key } of exercise(index).sets) correction.removeSet(exercise(index).key, key);
    }
    correction.save();
    expect(alive()).toEqual([]);
    expect(session()).toMatchObject({ total_sets: 0, total_volume_g: 0 });
  });

  it('adds a set after the others', () => {
    const { open, correction, exercise, touch, typeIn, alive } = setUp();
    open();
    correction.addSet(exercise(0).key);
    typeIn('40');
    expect(correction.canSave()).toBe(false);
    expect(correction.save()).toBe(false);
    touch(0, 2, 'both.reps');
    typeIn('15');
    expect(correction.canSave()).toBe(true);
    correction.save();
    expect(alive()).toContain('both 40×15');
  });

  it('a set that stayed empty is not written', () => {
    const { open, correction, exercise, alive } = setUp();
    open();
    correction.addSet(exercise(0).key);
    expect(correction.save()).toBe(true);
    expect(alive()).toHaveLength(4);
  });

  it('adds an exercise', () => {
    const world = setUp();
    const { open, correction, typeIn, touch, alive, onCorrected, db } = world;
    addExercise(world, { key: 'curl', shortName: 'Uginanie' });
    open();
    correction.addExercise('curl');
    typeIn('15');
    touch(3, 0, 'both.reps');
    typeIn('10');
    correction.save();
    expect(alive()).toContain('both 15×10');
    expect(onCorrected.mock.calls[0]?.[0]).toContain('curl');
    const row = db
      .select()
      .from(sessionExercises)
      .all()
      .find((one) => one.exercise_id === 'curl');
    expect(row).toMatchObject({ position: 3, set_type: 'weight_reps' });
  });

  it('an added exercise without a set leaves no trace, an unknown one is not added', () => {
    const world = setUp();
    const { open, correction, db } = world;
    addExercise(world, { key: 'curl' });
    open();
    correction.addExercise('curl');
    correction.addExercise('nobody knows it');
    expect(correction.view()?.exercises).toHaveLength(4);
    correction.save();
    expect(db.select().from(sessionExercises).all()).toHaveLength(3);
  });

  it('changes the order', () => {
    const { open, correction } = setUp();
    open();
    correction.move(1, 0);
    correction.save();
    open();
    expect(correction.view()?.exercises.map(({ exerciseId }) => exerciseId)).toEqual([
      'split',
      'pulldown',
      'plank',
    ]);
  });

  it('moves the workout to another day', () => {
    const { open, correction, session } = setUp();
    open();
    correction.startAt(new Date(2026, 10, 28, 8, 30));
    correction.lengthen(13);
    correction.save();
    const at = new Date(2026, 10, 28, 8, 30).getTime();
    expect(session()).toMatchObject({
      local_date: '2026-11-28',
      started_at: at,
      duration_s: 3600,
      ended_at: at + 3_600_000,
    });
  });

  it('does not touch sets it does not understand', () => {
    const world = setUp();
    const { open, correction, exercise, db } = world;
    open();
    const parent = exercise(2).key;
    correction.cancel();
    world.local.save('sets', 'held', {
      created_at: START,
      session_exercise_id: parent,
      position: 0,
      side: 'both',
      is_warmup: false,
      duration_s: 60,
      completed_at: START,
    });
    open();
    correction.lengthen(5);
    correction.save();
    const held = db
      .select()
      .from(sets)
      .all()
      .find(({ id }) => id === 'held');
    expect(held).toMatchObject({ duration_s: 60, deleted_at: null });
  });

  it('is all or nothing', () => {
    const { open, correction, touch, typeIn, alive, local, session } = setUp();
    const before = { sets: alive(), session: session() };
    open();
    touch(0, 0, 'both.kg');
    typeIn('60');
    jest.spyOn(local, 'save').mockImplementation((table, ...rest) => {
      if (table === 'sessions') throw new Error('full disk');
      return Reflect.apply(Object.getPrototypeOf(local).save, local, [table, ...rest]) as void;
    });
    expect(() => correction.save()).toThrow('full disk');
    expect({ sets: alive(), session: session() }).toEqual(before);
    expect(correction.view()).not.toBeNull();
  });

  it('removes the whole workout', () => {
    const { open, correction, alive, db, onCorrected } = setUp();
    open();
    correction.remove();
    expect(alive()).toEqual([]);
    expect(db.select().from(sessions).all()[0]?.deleted_at).not.toBeNull();
    expect(
      db
        .select()
        .from(sessionExercises)
        .all()
        .every(({ deleted_at }) => deleted_at !== null),
    ).toBe(true);
    expect(onCorrected).toHaveBeenCalledTimes(1);
    expect(correction.view()).toBeNull();
  });

  it('tells its screen about every change', () => {
    const { open, correction, touch } = setUp();
    const heard = jest.fn();
    correction.subscribe(heard);
    open();
    touch(0, 0, 'both.kg');
    correction.press('4');
    correction.stopTyping();
    expect(heard).toHaveBeenCalledTimes(4);
  });
});
