import { setUp, started } from '@/features/workout/testing/setUpWorkout';
import { WorkoutStore } from '@/features/workout';
import { badges } from '@/platform/db/schema/training';
import { exerciseRecords } from '@/platform/db/schema/history';

import { createHistory } from './createHistory';

jest.mock('expo-crypto', () => ({}));

const USER = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21';

function withHistory(world = setUp()) {
  const onCrash = jest.fn();
  let count = 100;
  const history = createHistory({
    local: world.local,
    userId: USER,
    workouts: world.repository,
    isWorkingOut: () => workout.view() !== null,
    breathe: () => Promise.resolve(),
    onCrash,
  });
  const workout: WorkoutStore = new WorkoutStore({
    repository: world.repository,
    clock: { now: () => new Date(2026, 10, 30, 18, count % 60) },
    ids: { next: () => `h-${(count += 1)}` },
    defer: (work) => work(),
    onFinished: (id) => history.onFinished(id),
  });
  const kept = () => world.db.select().from(exerciseRecords).all();
  const kinds = () =>
    world.db
      .select()
      .from(badges)
      .all()
      .map(({ kind }) => kind);
  const doOne = () => {
    workout.start('day');
    world.save('45', '12', workout);
    return workout.finish();
  };
  return { ...world, history, workout, onCrash, kept, kinds, doOne };
}

describe('a correction', () => {
  it('counts again at once, also while another workout is running', () => {
    const { doOne, history, local, workout } = withHistory();
    doOne();
    const heard = jest.fn();
    workout.start('day');
    history.store.changes.subscribe(heard);
    const before = history.store.changes.version();
    const [set] = history.store.repository.setsOf('pulldown');
    local.remove('sets', set?.id ?? '');
    expect(heard).not.toHaveBeenCalled();
    history.onCorrected(['pulldown']);
    expect(history.store.records.of('pulldown').heaviest).toBeNull();
    expect(history.store.changes.version()).toBeGreaterThan(before);
    expect(heard).toHaveBeenCalled();
  });

  it('that changes no record is heard of as well', () => {
    const { doOne, history } = withHistory();
    doOne();
    const heard = jest.fn();
    const stop = history.store.changes.subscribe(heard);
    history.onCorrected([]);
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
    history.onCorrected([]);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('from another phone is heard of before its records are counted', () => {
    const { doOne, history, local } = withHistory();
    doOne();
    const heard = jest.fn();
    history.store.changes.subscribe(heard);
    local.remove('sets', history.store.repository.setsOf('pulldown')[0]?.id ?? '');
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

describe('the end of a workout', () => {
  it('leaves records and badges behind before anything else is drawn', () => {
    const { doOne, kept, kinds, history } = withHistory();
    expect(doOne()).toBe('finished');
    expect(kept().map(({ exercise_id }) => exercise_id)).toEqual(['pulldown']);
    expect(kinds()).toEqual(['start']);
    expect(history.store.records.of('pulldown').heaviest?.grams).toBe(45_000);
  });

  it('of an empty one leaves nothing', () => {
    const { workout, kept, kinds } = withHistory();
    workout.start('day');
    expect(workout.finish()).toBe('discarded');
    expect(kept()).toEqual([]);
    expect(kinds()).toEqual([]);
  });

  it('is not lost when the records fail', () => {
    const { doOne, history, onCrash, session } = withHistory();
    jest.spyOn(history.store.repository, 'hasBadge').mockImplementation(() => {
      throw new Error('broken');
    });
    expect(doOne()).toBe('finished');
    expect(session()?.status).toBe('finished');
    expect(onCrash).toHaveBeenCalledTimes(1);
  });

  it('is caught up with at the next start when the app was killed just then', async () => {
    const world = started();
    world.save('45', '12');
    world.store.finish();
    const { history, kinds, kept } = withHistory(world);
    expect(kinds()).toEqual([]);
    history.start();
    expect(kinds()).toEqual(['start']);
    expect(kept()).toHaveLength(1);
    history.start();
    expect(kinds()).toEqual(['start']);
  });

  it('tells nobody about a workout that was thrown away', () => {
    const { workout, history, save } = withHistory();
    workout.start('day');
    save('45', '12', workout);
    const read = jest.spyOn(history.store.repository, 'workout');
    workout.discard();
    expect(read).not.toHaveBeenCalled();
  });

  it('hears of other sets, but not of other things', async () => {
    const { history, local } = withHistory();
    const refresh = jest.spyOn(history.store.records, 'refresh');
    local.save('plans', 'p', { created_at: 1, name: 'P', source: 'own', status: 'archived' });
    expect(refresh).not.toHaveBeenCalled();
    local.remove('plans', 'p');
    local.save('session_exercises', 'x', {
      created_at: 1,
      session_id: 'none',
      exercise_id: 'row',
      position: 0,
      skipped: false,
      set_type: 'weight_reps',
    });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('counts nothing while sets are being saved', () => {
    const { workout, save, history } = withHistory();
    workout.start('day');
    const refresh = jest.spyOn(history.store.records, 'refresh');
    save('45', '12', workout);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('follows a workout that arrives from another phone', async () => {
    const { doOne, local, history } = withHistory();
    doOne();
    const { store } = history;
    await store.records.refresh();
    const id = store.repository.workouts()[0]?.id ?? '';
    local.remove('sessions', id);
    await store.records.refresh();
    expect(store.records.of('pulldown').heaviest).toBeNull();
  });

  it('a full week of the plan is a badge', () => {
    const { doOne, kinds } = withHistory();
    doOne();
    expect(kinds()).not.toContain('fullWeek');
    // The plan has this training twice a week.
    doOne();
    expect(kinds()).toContain('fullWeek');
  });
});
