import { summaryOf } from '../application/summary';
import { setUp, three } from '../testing/setUpSummary';

jest.mock('expo-crypto', () => ({}));

describe('the summary', () => {
  it('of the first workout has nothing to compare with, and no records', () => {
    const { addWorkout, summary } = setUp();
    addWorkout('a', { date: '2026-11-23', day: 'upper', sets: { row: three(40) } });
    expect(summary('a')).toMatchObject({
      isFirst: true,
      records: [],
      rows: [],
      ready: [],
      comparedWith: null,
      strongestWeeks: null,
      workout: { name: 'Góra', grams: 1_200_000, sets: 3, seconds: 3600 },
    });
  });

  it('compares with the same training, not with the latest one', () => {
    const { addWorkout, summary } = setUp();
    addWorkout('a', { date: '2026-11-16', day: 'upper', sets: { row: three(40) } });
    addWorkout('b', { date: '2026-11-20', day: 'lower', sets: { row: three(60) } });
    addWorkout('c', { date: '2026-11-23', day: 'upper', sets: { row: three(42.5) } });
    const { comparedWith, rows } = summary('c');
    expect(comparedWith?.toString()).toBe('2026-11-16');
    expect(rows).toEqual([
      {
        exerciseId: 'row',
        name: 'name of row',
        comparison: { kind: 'weight', difference: 2500 },
      },
    ]);
  });

  it('leaves out an exercise that was not in it', () => {
    const { addWorkout, summary } = setUp();
    addWorkout('z', { date: '2026-11-09', day: 'lower', sets: { press: three(20) } });
    addWorkout('a', { date: '2026-11-16', day: 'upper', sets: { row: three(40) } });
    addWorkout('b', { date: '2026-11-23', day: 'upper', sets: { press: three(25) } });
    expect(summary('b').rows).toEqual([]);
  });

  it('of a training done for the first time compares every exercise with its last time', () => {
    const { addWorkout, summary } = setUp();
    addWorkout('a', { date: '2026-11-09', day: 'lower', sets: { row: three(60) } });
    addWorkout('b', { date: '2026-11-16', day: 'lower', sets: { row: three(40) } });
    addWorkout('c', { date: '2026-11-23', day: 'upper', sets: { row: three(40, 12) } });
    const { comparedWith, rows, isFirst } = summary('c');
    expect(isFirst).toBe(false);
    expect(comparedWith).toBeNull();
    expect(rows).toMatchObject([{ comparison: { kind: 'reps', difference: 2 } }]);
  });

  it('a workout without a plan never pretends to repeat another one', () => {
    const { addWorkout, summary } = setUp();
    addWorkout('a', { date: '2026-11-16', sets: { row: three(40) } });
    addWorkout('b', { date: '2026-11-23', sets: { row: three(40) } });
    expect(summary('b').comparedWith).toBeNull();
    expect(summary('b').strongestWeeks).toBeNull();
  });

  it('of an old workout does not know the future', () => {
    const { addWorkout, summary } = setUp();
    addWorkout('a', { date: '2026-11-09', day: 'upper', sets: { row: three(40) } });
    addWorkout('b', { date: '2026-11-16', day: 'upper', sets: { row: three(45) } });
    addWorkout('c', { date: '2026-11-23', day: 'upper', sets: { row: three(80) } });
    expect(summary('b').records).toMatchObject([{ event: { kind: 'weight', grams: 45_000 } }]);
    expect(summary('b').comparedWith?.toString()).toBe('2026-11-09');
    expect(summary('a').isFirst).toBe(true);
  });

  it('shows one record of an exercise: the weight before the repetitions', () => {
    const { addWorkout, summary } = setUp();
    addWorkout('a', {
      date: '2026-11-16',
      day: 'upper',
      sets: { row: three(40), press: three(20) },
    });
    addWorkout('b', {
      date: '2026-11-23',
      day: 'upper',
      sets: {
        row: [
          [40, 12],
          [45, 5],
        ],
        press: three(20, 11),
      },
    });
    expect(
      summary('b').records.map(({ name, event }) => [name, event.kind, event.grams, event.reps]),
    ).toEqual([
      ['name of row', 'weight', 45_000, 5],
      ['name of press', 'reps', 20_000, 11],
    ]);
  });

  it('does not repeat the records of earlier workouts', () => {
    const { addWorkout, summary } = setUp();
    addWorkout('a', { date: '2026-11-09', day: 'upper', sets: { row: three(40) } });
    addWorkout('b', { date: '2026-11-16', day: 'upper', sets: { row: three(45) } });
    addWorkout('c', { date: '2026-11-23', day: 'upper', sets: { row: three(45) } });
    expect(summary('c').records).toEqual([]);
  });

  it('an exercise done twice is one exercise', () => {
    const { addWorkout, summary, local } = setUp();
    addWorkout('a', { date: '2026-11-16', day: 'upper', sets: { row: three(40) } });
    addWorkout('b', {
      date: '2026-11-23',
      day: 'upper',
      sets: { row: three(45), press: three(40) },
    });
    local.save('session_exercises', 'b-press', {
      created_at: 1,
      session_id: 'b',
      exercise_id: 'row',
      position: 1,
      skipped: false,
      set_type: 'weight_reps',
    });
    expect(summary('b').rows).toMatchObject([{ comparison: { kind: 'weight', difference: 5000 } }]);
  });

  it('a deleted exercise is gone', () => {
    const { addWorkout, local, repository } = setUp();
    addWorkout('a', { date: '2026-11-16', sets: { row: three(40), press: three(20) } });
    local.remove('session_exercises', 'a-press');
    expect(repository.exercisesOf('a').map(({ exerciseId }) => exerciseId)).toEqual(['row']);
  });

  it('says "3 × 12" when every set reached the top of the plan', () => {
    const { addWorkout, summary } = setUp();
    addWorkout('a', {
      date: '2026-11-23',
      day: 'upper',
      sets: { row: three(40, 12), press: three(20, 11) },
    });
    expect(summary('a').ready).toEqual([
      { name: 'name of row', target: { sets: 3, mostReps: 12 } },
    ]);
  });

  it('does not measure a swapped exercise with the plan of another one', () => {
    const { addWorkout, summary, local } = setUp();
    addWorkout('a', { date: '2026-11-23', day: 'upper', sets: { row: three(40, 12) } });
    local.save('session_exercises', 'a-row', {
      created_at: 1,
      session_id: 'a',
      exercise_id: 'pulldown',
      position: 0,
      plan_item_id: 'upper-row',
      skipped: false,
      set_type: 'weight_reps',
    });
    expect(summary('a').ready).toEqual([]);
  });

  it('knows the strongest training for weeks', () => {
    const { addWorkout, summary } = setUp();
    addWorkout('a', { date: '2026-10-19', day: 'upper', sets: { row: three(30) } });
    addWorkout('b', { date: '2026-11-16', day: 'upper', sets: { row: three(35) } });
    addWorkout('c', { date: '2026-11-23', day: 'upper', sets: { row: three(40) } });
    expect(summary('c').strongestWeeks).toBe(5);
    expect(summary('b').strongestWeeks).toBe(4);
  });

  it('does not exist for a workout that was never finished', () => {
    const { addWorkout, repository } = setUp();
    addWorkout('a', { date: '2026-11-23', status: 'active', sets: { row: three(40) } });
    expect(summaryOf(repository, 'a')).toBeNull();
    expect(summaryOf(repository, 'nothing')).toBeNull();
  });
});
