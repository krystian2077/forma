import { badges } from '@/platform/db/schema/training';

import { setUp, three } from '../testing/setUpSummary';

jest.mock('expo-crypto', () => ({}));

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

  it('of an old workout does not count later ones', () => {
    const { addWorkout, give, earned } = setUp();
    addWorkout('a', { date: '2026-11-16', sets: { row: three(10) } });
    addWorkout('b', { date: '2026-11-23', sets: { row: three(40) } });
    give('a');
    expect(earned('a')).toEqual(['start']);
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
