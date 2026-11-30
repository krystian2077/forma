import { badgeShelf } from './badgeShelf';

const told = (...earned: Parameters<typeof badgeShelf>[0]) =>
  badgeShelf(earned).map(
    ({ kind, level, isEarned, count }) =>
      `${isEarned ? '' : '-'}${kind}${level === null ? '' : ` ${level}`}${count > 1 ? ` ×${count}` : ''}`,
  );

describe('the shelf of badges', () => {
  it('shows what there is to earn, the first step of each', () => {
    expect(told()).toEqual([
      '-start',
      '-workouts 10',
      '-tons 1',
      '-months 1',
      '-record',
      '-repsRecord',
      '-fullWeek',
      '-weeks 2',
      '-levelUp',
      '-balance',
    ]);
  });

  it('shows the highest step and the next one, what was earned first', () => {
    const shelf = told(
      { kind: 'workouts', level: 10 },
      { kind: 'workouts', level: 25 },
      { kind: 'record', level: null },
    );
    expect(shelf.slice(0, 2)).toEqual(['workouts 25', 'record']);
    expect(shelf).toContain('-workouts 50');
    expect(shelf).not.toContain('workouts 10');
    expect(shelf).not.toContain('-workouts 100');
  });

  it('after the last step there is no next one', () => {
    const shelf = told({ kind: 'tons', level: 100 });
    expect(shelf.filter((text) => text.includes('tons'))).toEqual(['tons 100']);
  });

  it('counts full weeks', () => {
    const week = { kind: 'fullWeek', level: null } as const;
    expect(told(week, week, week)[0]).toBe('fullWeek ×3');
  });
});
