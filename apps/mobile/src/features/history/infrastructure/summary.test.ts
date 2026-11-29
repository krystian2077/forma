import { badges } from '@/platform/db/schema/training';

import { award } from '../application/award';
import { summaryOf } from '../application/summary';
import { setUpHistory } from '../testing/setUpHistory';

jest.mock('expo-crypto', () => ({}));

const three = (kg: number, reps = 10) =>
  [
    [kg, reps],
    [kg, reps],
    [kg, reps],
  ] as const;

function setUp({ isWeekFull = false } = {}) {
  const world = setUpHistory();
  world.addPlanDay('upper', ['row', 'press']);
  const give = (id: string) =>
    award({ repository: world.repository, isWeekFull: () => isWeekFull }, id);
  const summary = (id: string) => {
    const found = summaryOf(world.repository, id);
    if (!found) throw new Error(`No workout ${id}`);
    return found;
  };
  const earned = (id: string) =>
    summary(id).badges.map(({ kind, level }) => (level === null ? kind : `${kind} ${level}`));
  return { ...world, give, summary, earned };
}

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
      { name: 'name of row', comparison: { kind: 'weight', difference: 2500 } },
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

describe('awarding', () => {
  it('gives what the workout earned, and gives it once', () => {
    const { addWorkout, give, earned, db } = setUp();
    addWorkout('a', { date: '2026-11-16', day: 'upper', sets: { row: three(40) } });
    give('a');
    give('a');
    expect(earned('a')).toEqual(['start', 'tons 1']);
    expect(db.select().from(badges).all()).toHaveLength(2);

    addWorkout('b', { date: '2026-11-23', day: 'upper', sets: { row: three(45) } });
    give('b');
    expect(earned('b')).toEqual(['record']);
    expect(earned('a')).toEqual(['start', 'tons 1']);
  });

  it('gives nothing for a workout that was not finished', () => {
    const { addWorkout, give, db } = setUp();
    addWorkout('a', { date: '2026-11-16', status: 'discarded', sets: { row: three(40) } });
    give('a');
    expect(db.select().from(badges).all()).toEqual([]);
  });

  it('counts repetitions, full weeks and months', () => {
    const { addWorkout, give, earned } = setUp({ isWeekFull: true });
    addWorkout('a', { date: '2026-10-16', sets: { row: three(40) } });
    give('a');
    addWorkout('b', { date: '2026-11-16', sets: { row: three(40, 11) } });
    give('b');
    expect(earned('b').sort()).toEqual(['fullWeek', 'months 1', 'repsRecord']);
    addWorkout('c', { date: '2026-11-23', sets: { row: three(40) } });
    give('c');
    expect(earned('c').sort()).toEqual(['fullWeek', 'weeks 2']);
  });

  it.each([
    ['more weight after 3 × 12', 12, 42.5, true],
    ['more weight before 3 × 12', 11, 42.5, false],
    ['3 × 12 with the same weight', 12, 40, false],
  ])('%s', (...[, reps, kg, expected]) => {
    const { addWorkout, give, earned } = setUp();
    addWorkout('a', { date: '2026-11-16', day: 'upper', sets: { row: three(40, reps) } });
    addWorkout('b', { date: '2026-11-23', day: 'upper', sets: { row: three(kg, 8) } });
    give('b');
    expect(earned('b').includes('levelUp')).toBe(expected);
  });

  it.each([
    ['four times alike', [10, 10, 10, 10], true],
    ['within five hundredths', [19, 19, 19, 19], true],
    ['one time apart', [20, 20, 14, 20], false],
    ['only three times', [20, 20, 20], false],
    ['an old difference is forgiven', [5, 20, 20, 20, 20], true],
  ])('left and right: %s', (...[, left, expected]) => {
    const { addWorkout, give, earned } = setUp();
    const right = left.includes(10) ? 10 : 20;
    left.forEach((reps, index) =>
      addWorkout(`w${index}`, {
        date: `2026-11-${String(1 + index * 7).padStart(2, '0')}`,
        sets: {
          split: [
            [20, reps, 'left'],
            [20, right, 'right'],
          ],
        },
      }),
    );
    const last = `w${left.length - 1}`;
    give(last);
    expect(earned(last).includes('balance')).toBe(expected);
  });

  it('an exercise for both sides at once is not balanced', () => {
    const { addWorkout, give, earned } = setUp();
    [1, 8, 15, 22].forEach((day) =>
      addWorkout(`w${day}`, {
        date: `2026-11-${String(day).padStart(2, '0')}`,
        sets: { row: three(40) },
      }),
    );
    give('w22');
    expect(earned('w22')).not.toContain('balance');
  });

  it('a badge stays after the workout is corrected or deleted', () => {
    const { addWorkout, give, local, repository } = setUp();
    addWorkout('a', { date: '2026-11-16', sets: { row: three(40) } });
    addWorkout('b', { date: '2026-11-23', sets: { row: three(400) } });
    give('b');
    local.remove('sessions', 'b');
    expect(repository.badges().map(({ kind }) => kind)).toContain('record');
  });

  it('has one id on every phone', () => {
    const ids = () => {
      const { addWorkout, give, db } = setUp({ isWeekFull: true });
      addWorkout('a', { date: '2026-11-16', sets: { row: three(40) } });
      give('a');
      return db
        .select()
        .from(badges)
        .all()
        .map(({ id }) => id)
        .sort();
    };
    expect(ids()).toEqual(ids());
  });

  it('a badge of a newer version of the app is left alone', () => {
    const { local, repository } = setUp();
    local.save('badges', 'x', { created_at: 1, kind: 'moonwalk', achieved_at: 1 });
    expect(repository.badges()).toEqual([]);
  });
});
