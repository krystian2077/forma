import { outbox } from '@/platform/db/schema/sync';

import { performances } from '../domain/lifts';
import { recordsOf } from '../domain/records';
import { RecordKeeper } from '../application/RecordKeeper';
import { setUpHistory } from '../testing/setUpHistory';

jest.mock('expo-crypto', () => ({}));

const three = (kg: number) =>
  [
    [kg, 10],
    [kg, 9],
    [kg, 8],
  ] as const;

function withTwo() {
  const world = setUpHistory();
  world.addWorkout('a', { date: '2026-11-16', sets: { row: three(40), squat: three(60) } });
  world.addWorkout('b', { date: '2026-11-23', sets: { row: three(45) } });
  return world;
}

const heaviest = ({ keeper }: ReturnType<typeof setUpHistory>, id = 'row') =>
  keeper.of(id).heaviest?.grams ?? null;

describe('records kept on the phone', () => {
  it('are computed from finished workouts', async () => {
    const world = withTwo();
    expect(heaviest(world)).toBeNull();
    await world.keeper.refresh();
    expect(heaviest(world)).toBe(45_000);
    expect(world.keeper.of('row').events).toMatchObject([{ kind: 'weight', sessionId: 'b' }]);
  });

  it.each(['active', 'discarded'] as const)('leave out a workout that is %s', async (status) => {
    const world = withTwo();
    world.addWorkout('c', { date: '2026-11-25', status, sets: { row: three(80) } });
    await world.keeper.refresh();
    expect(heaviest(world)).toBe(45_000);
  });

  it('follow a corrected set', async () => {
    const world = withTwo();
    await world.keeper.refresh();
    const { local, keeper } = world;
    local.save('sets', 'b-row-0', {
      created_at: 1,
      session_exercise_id: 'b-row',
      position: 0,
      side: 'both',
      is_warmup: false,
      weight_g: 42_500,
      reps: 10,
      completed_at: 1,
    });
    local.remove('sets', 'b-row-1');
    local.remove('sets', 'b-row-2');
    keeper.refreshNow(['row']);
    expect(heaviest(world)).toBe(42_500);
  });

  it('follow a single corrected set', async () => {
    const world = withTwo();
    await world.keeper.refresh();
    const set = { created_at: 1, session_exercise_id: 'b-row', position: 0, completed_at: 1 };
    world.local.save('sets', 'b-row-0', {
      ...set,
      side: 'both',
      is_warmup: false,
      weight_g: 70_000,
      reps: 1,
    });
    world.keeper.refreshNow(['row']);
    expect(heaviest(world)).toBe(70_000);
  });

  it('a warm-up and a working set in the same place are two sets', async () => {
    const world = withTwo();
    world.local.save('sets', 'b-warm', {
      created_at: 1,
      session_exercise_id: 'b-row',
      position: 0,
      side: 'both',
      is_warmup: true,
      weight_g: 20_000,
      reps: 5,
      completed_at: 1,
    });
    const places = world.repository
      .setsOf('row')
      .filter(({ sessionId, position }) => sessionId === 'b' && position === 0)
      .map(({ place }) => place);
    expect(new Set(places).size).toBe(2);
  });

  it('count the weight that was added to the body', async () => {
    const world = withTwo();
    world.local.save('sets', 'b-row-0', {
      created_at: 1,
      session_exercise_id: 'b-row',
      position: 0,
      side: 'both',
      is_warmup: false,
      weight_g: 1000,
      added_weight_g: 90_000,
      reps: 1,
      completed_at: 1,
    });
    await world.keeper.refresh();
    expect(heaviest(world)).toBe(90_000);
  });

  it('follow a deleted workout, down to nothing', async () => {
    const world = withTwo();
    await world.keeper.refresh();
    world.local.remove('sessions', 'b');
    await world.keeper.refresh();
    expect(heaviest(world)).toBe(40_000);
    world.local.remove('sessions', 'a');
    await world.keeper.refresh();
    expect(heaviest(world)).toBeNull();
    expect(world.repository.knownFingerprints().size).toBe(0);
  });

  it('follow an exercise that became another one', async () => {
    const world = withTwo();
    await world.keeper.refresh();
    world.local.save('session_exercises', 'b-row', {
      created_at: 1,
      session_id: 'b',
      exercise_id: 'squat',
      position: 0,
      skipped: false,
      set_type: 'weight_reps',
    });
    await world.keeper.refresh();
    expect(heaviest(world)).toBe(40_000);
    expect(world.keeper.of('squat').points).toHaveLength(2);
  });

  it('follow a workout moved before another one', async () => {
    const world = withTwo();
    await world.keeper.refresh();
    const { local, repository } = world;
    const { id: _, ...row } = { ...repository.workout('b'), id: 'b' };
    expect(row.name).toBe('Góra');
    local.save('sessions', 'b', {
      created_at: 1,
      name_snapshot: 'Góra',
      local_date: '2026-11-02',
      started_at: Date.parse('2026-11-02T17:00:00'),
      status: 'finished',
      duration_s: 1,
      total_volume_g: 1,
      total_sets: 3,
      source: 'phone',
    });
    await world.keeper.refresh();
    expect(world.keeper.of('row').events).toEqual([]);
    expect(world.keeper.of('row').points.map(({ sessionId }) => sessionId)).toEqual(['b', 'a']);
  });

  it('never leave the phone', async () => {
    const world = withTwo();
    const before = world.db.select().from(outbox).all().length;
    await world.keeper.refresh();
    expect(world.db.select().from(outbox).all()).toHaveLength(before);
  });

  it('are finished by the next run when the app was killed in between', async () => {
    const world = withTwo();
    const { repository } = world;
    const killed = new RecordKeeper(repository, () => new Promise(() => undefined));
    void killed.refresh();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(repository.knownFingerprints().size).toBe(1);
    await world.keeper.refresh();
    expect(repository.knownFingerprints()).toEqual(repository.fingerprints());
    expect(world.keeper.of('squat').heaviest?.grams).toBe(60_000);
  });

  it('are computed again only for exercises that changed', async () => {
    const world = withTwo();
    await world.keeper.refresh();
    const read = jest.spyOn(world.repository, 'setsOf');
    await world.keeper.refresh();
    expect(read).not.toHaveBeenCalled();
    world.addWorkout('c', { date: '2026-11-25', sets: { squat: three(70) } });
    await world.keeper.refresh();
    expect(read.mock.calls).toEqual([['squat']]);
  });

  it('a set saved during a run is found by the run that follows', async () => {
    const world = withTwo();
    let isFirst = true;
    const keeper = new RecordKeeper(world.repository, () => {
      if (isFirst) {
        isFirst = false;
        world.addWorkout('c', { date: '2026-11-25', sets: { row: three(50) } });
        void keeper.refresh();
      }
      return Promise.resolve();
    });
    await keeper.refresh();
    expect(world.repository.knownFingerprints()).toEqual(world.repository.fingerprints());
    expect(heaviest(world)).toBe(50_000);
  });

  it('tell the screens, once, and only when something changed', async () => {
    const world = withTwo();
    const heard = jest.fn();
    world.keeper.subscribe(heard);
    await world.keeper.refresh();
    await world.keeper.refresh();
    world.keeper.refreshNow(['row']);
    expect(heard).toHaveBeenCalledTimes(1);
    world.addWorkout('c', { date: '2026-11-25', sets: { row: three(50) } });
    world.keeper.refreshNow(['row', 'row']);
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it('a stopped keeper touches nothing any more', async () => {
    const world = withTwo();
    const keeper = new RecordKeeper(world.repository, () => {
      keeper.stop();
      return Promise.resolve();
    });
    await keeper.refresh();
    expect(world.repository.knownFingerprints().size).toBe(1);
    await keeper.refresh();
    expect(world.repository.knownFingerprints().size).toBe(1);
  });

  it('a keeper stopped before its run does not ask a closed database', async () => {
    const world = withTwo();
    const ask = jest.spyOn(world.repository, 'fingerprints');
    const run = world.keeper.refresh();
    world.keeper.stop();
    await run;
    expect(ask).not.toHaveBeenCalled();
  });

  it('step by step are the same as from the beginning', async () => {
    const world = setUpHistory();
    const { keeper, repository, local } = world;
    const pick = (seed: number, max: number) => Math.floor(Math.abs(Math.sin(seed)) * 1e4) % max;
    for (let step = 0; step < 60; step += 1) {
      const date = `2026-${String(1 + pick(step, 9)).padStart(2, '0')}-1${pick(step * 3, 9)}`;
      const exercise = ['row', 'squat', 'press'][pick(step * 5, 3)] ?? 'row';
      if (step % 7 === 6) local.remove('sessions', `w${pick(step * 11, step)}`);
      else if (step % 5 === 4) local.remove('sets', `w${pick(step * 13, step)}-${exercise}-0`);
      else world.addWorkout(`w${step}`, { date, sets: { [exercise]: three(40 + pick(step, 9)) } });
      if (step % 2) keeper.refreshNow([exercise]);
      else await keeper.refresh();
    }
    await keeper.refresh();
    for (const id of ['row', 'squat', 'press']) {
      expect(repository.records(id)).toEqual(recordsOf(performances(repository.setsOf(id))));
    }
  });

  it('for three years of workouts stay within reason', async () => {
    const { addWorkout, keeper, repository, local } = setUpHistory();
    const names = Array.from({ length: 30 }, (_, index) => `exercise-${index}`);
    local.transaction(() => {
      for (let week = 0; week < 156; week += 1) {
        for (let day = 0; day < 5; day += 1) {
          const at = new Date(Date.UTC(2023, 0, 2 + week * 7 + day)).toISOString().slice(0, 10);
          const chosen = names.slice(day * 5, day * 5 + 5);
          addWorkout(`${week}-${day}`, {
            date: at,
            sets: Object.fromEntries(chosen.map((name) => [name, three(40 + (week % 20))])),
          });
        }
      }
    });
    const read = jest.spyOn(repository, 'setsOf');
    await keeper.refresh();
    expect(read).toHaveBeenCalledTimes(25);
    read.mockClear();
    addWorkout('new', { date: '2026-12-01', sets: { 'exercise-0': three(90) } });
    keeper.refreshNow(['exercise-0']);
    expect(read).toHaveBeenCalledTimes(1);
    expect(keeper.of('exercise-0').points).toHaveLength(157);
  }, 30_000);
});
