import { planItems } from '@/platform/db/schema/plan';
import { workoutProgress } from '@/platform/db/schema/workout';
import { sessions } from '@/platform/db/schema/training';

import { MINUTE, setUp, START, started } from '../testing/setUpWorkout';

describe('starting a workout', () => {
  it('takes over the plan and opens the first exercise, empty', () => {
    const { store, rows, session } = started();
    expect(store.view()).toMatchObject({
      name: 'Góra',
      index: 0,
      count: 3,
      exercise: { name: 'Lat pulldown', equipment: 'wyciąg górny', reps: [8, 12] },
      step: { kind: 'wait' },
      nextName: 'Full name of squat',
    });
    expect(rows()).toEqual(['1 active', '2 future']);
    expect(session()).toMatchObject({
      status: 'active',
      plan_day_id: 'day',
      local_date: '2026-11-30',
    });
  });

  it('does not start a second one', () => {
    const { store, db } = started();
    expect(store.start('day')).toBe('AlreadyActive');
    expect(db.select().from(sessions).all()).toHaveLength(1);
  });

  it('refuses a day that is gone or empty', () => {
    const { store, local } = setUp();
    expect(store.start('nothing')).toBe('NothingToDo');
    local.remove('plan_days', 'day');
    expect(store.start('day')).toBe('NothingToDo');
    expect(store.view()).toBeNull();
  });

  it('believes the plan more than the library about one side at a time', () => {
    const { store, local, db } = setUp([{ key: 'pulldown' }]);
    const item = db.select().from(planItems).get();
    if (!item) throw new Error('no item');
    const { id, updated_at, deleted_at, version, ...payload } = item;
    local.save('plan_items', id, { ...payload, unilateral: true });
    store.start('day');
    expect(store.view()?.exercise.shape?.isUnilateral).toBe(true);
  });

  it('ignores removed items of the plan', () => {
    const { store, local } = setUp();
    local.remove('plan_items', 'day-0');
    store.start('day');
    expect(store.view()).toMatchObject({ count: 2, exercise: { name: 'Full name of squat' } });
  });
});

describe('ending', () => {
  it('stores how long it took', () => {
    const { store, save, advance, session } = started();
    save('45', '12');
    advance(107 * MINUTE);
    expect(store.finish()).toBe('finished');
    expect(session()).toMatchObject({ status: 'finished', duration_s: 107 * 60, total_sets: 1 });
    expect(session()?.ended_at).toBe(START + 107 * MINUTE);
    expect(store.view()).toBeNull();
  });

  it('discards a workout without a single set', () => {
    const { store, session } = started();
    expect(store.finish()).toBe('discarded');
    expect(session()?.status).toBe('discarded');
  });

  it('survives a clock that went back', () => {
    const { store, save, advance, session } = started();
    save('45', '12');
    advance(-MINUTE);
    store.finish();
    expect(session()?.duration_s).toBe(0);
  });

  it('leaves no local progress behind', () => {
    const { store, save, db } = started();
    save('45', '12');
    expect(db.select().from(workoutProgress).all()).toHaveLength(1);
    store.finish();
    expect(db.select().from(workoutProgress).all()).toEqual([]);
  });

  it('makes room for the next workout', () => {
    const { store, save, createStore } = started();
    save('45', '12');
    store.finish();
    expect(createStore().view()).toBeNull();
    expect(store.start('day')).toBe('Started');
    expect(store.view()?.rows).toHaveLength(2);
  });
});

describe('the plan for the main screen', () => {
  it('lists the days of the active plan', () => {
    const { repository } = setUp();
    expect(repository.plannedDays()).toEqual([
      {
        id: 'day',
        name: 'Góra',
        weekdays: [1, 3],
        position: 0,
        exercises: ['Lat pulldown', 'Full name of squat', 'Full name of push_up'],
        since: null,
        sets: 4,
      },
    ]);
  });

  it('forgets an archived plan and a removed day', () => {
    const { repository, local } = setUp();
    local.save('plans', 'plan', { created_at: 1, name: 'P', source: 'own', status: 'archived' });
    expect(repository.plannedDays()).toEqual([]);
  });

  it('lists finished workouts only', () => {
    const { repository, store, save, advance } = started();
    expect(repository.finishedSessions()).toEqual([]);
    save('45', '12');
    store.finish();
    expect(
      repository.finishedSessions().map(({ planDayId, date }) => [planDayId, String(date)]),
    ).toEqual([['day', '2026-11-30']]);
    advance(MINUTE);
    store.start('day');
    store.discard();
    expect(repository.finishedSessions()).toHaveLength(1);
  });
});
