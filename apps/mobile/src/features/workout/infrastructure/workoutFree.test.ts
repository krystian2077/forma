import { sessionExercises } from '@/platform/db/schema/training';

import { setUp } from '../testing/setUpWorkout';

describe('a workout that is in no plan', () => {
  it('has the chosen exercises, three sets of each', () => {
    const { store, session } = setUp();
    expect(store.startWith('Na szybko', ['push_up', 'nothing', 'pulldown'])).toBe('Started');
    expect(store.view()).toMatchObject({ name: 'Na szybko', count: 2 });
    expect(store.view()?.exercise).toMatchObject({ exerciseId: 'push_up', planItemId: null });
    expect(store.view()?.rows).toHaveLength(3);
    expect(session()).toMatchObject({ plan_day_id: null, name_snapshot: 'Na szybko' });
  });

  it('is the same one after the app was killed', () => {
    const { store, createStore, save, rows } = setUp();
    store.startWith('Na szybko', ['pulldown']);
    save('40', '10');
    const again = createStore();
    expect(again.view()).toMatchObject({ name: 'Na szybko', count: 1 });
    expect(rows(again)).toEqual(rows(store));
    expect(again.view()?.rows).toHaveLength(3);
  });

  it('needs something to do, and no other workout running', () => {
    const { store } = setUp();
    expect(store.startWith('Na szybko', [])).toBe('NothingToDo');
    expect(store.startWith('Na szybko', ['nothing'])).toBe('NothingToDo');
    expect(store.view()).toBeNull();
    store.start('day');
    expect(store.startWith('Na szybko', ['pulldown'])).toBe('AlreadyActive');
    expect(store.view()?.name).toBe('Góra');
  });

  it('ends like any other', () => {
    const { store, save, session } = setUp();
    store.startWith('Na szybko', ['pulldown']);
    save('40', '10');
    expect(store.finish()).toBe('finished');
    expect(session()).toMatchObject({ status: 'finished', total_sets: 1, total_volume_g: 400_000 });
  });
});

describe('one more exercise', () => {
  it('joins at the end and is the one to do now', () => {
    const { store, save } = setUp();
    store.start('day');
    save('40', '10');
    const before = store.view()?.count ?? 0;
    expect(store.append('push_up')).toBe(true);
    expect(store.view()).toMatchObject({ count: before + 1, index: before });
    expect(store.view()?.exercise.exerciseId).toBe('push_up');
    store.go(0);
    expect(store.view()?.rows[0]?.state).toBe('saved');
  });

  it('stands after all the others', () => {
    const { store, db } = setUp();
    store.start('day');
    store.append('push_up');
    store.append('pulldown');
    const positions = db
      .select()
      .from(sessionExercises)
      .all()
      .map(({ position }) => position);
    expect(positions).toEqual([0, 1, 2, 3, 4]);
  });

  it('keeps what was being typed', () => {
    const { store, type } = setUp();
    store.start('day');
    type('4');
    store.append('push_up');
    store.go(0);
    expect(Object.values(store.view()?.draft?.cells ?? {})).toContain('4');
  });

  it('is not added when nobody knows it, or nothing is running', () => {
    const { store } = setUp();
    expect(store.append('pulldown')).toBe(false);
    store.start('day');
    const before = store.view()?.count;
    expect(store.append('nothing')).toBe(false);
    expect(store.view()?.count).toBe(before);
  });

  it('stays after the app was killed', () => {
    const { store, createStore } = setUp();
    store.start('day');
    store.append('push_up');
    const again = createStore();
    expect(again.view()?.count).toBe(store.view()?.count);
    again.go((again.view()?.count ?? 1) - 1);
    expect(again.view()?.exercise.exerciseId).toBe('push_up');
  });
});
