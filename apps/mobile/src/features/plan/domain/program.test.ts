import { newItem } from './planDay';
import {
  filtered,
  filtersOf,
  freeWeekday,
  repsOf,
  toPlanItem,
  weekdaysOfDays,
  type Program,
  type ProgramItem,
} from './program';

const item = (reps: readonly [number, number] | null): ProgramItem => ({
  exercise: 'row',
  sets: 4,
  reps,
  durationS: reps ? null : 45,
  restS: 90,
  isUnilateral: true,
});
const program = (change: Partial<Program> = {}): Program => ({
  id: 'p',
  version: 1,
  name: 'Full Body',
  subtitle: '',
  why: '',
  safety: '',
  level: 'beginner',
  goal: 'fitness',
  daysPerWeek: 3,
  weeks: 8,
  equipment: ['barbell'],
  weekdays: [1, 3, 5],
  days: [
    { key: 'a', name: 'A', items: [item([8, 12]), item([8, 12]), item(null)] },
    { key: 'b', name: 'B', items: [item([5, 5])] },
  ],
  ...change,
});

describe('programs', () => {
  const programs = [
    program({ id: 'gym' }),
    program({ id: 'home', equipment: ['dumbbell', 'bodyweight'] }),
    program({ id: 'six', daysPerWeek: 6 }),
  ];

  it('are filtered by days and by place', () => {
    expect(filtersOf(programs)).toEqual(['all', 3, 6, 'home']);
    const found = (filter: Parameters<typeof filtered>[1]) =>
      filtered(programs, filter).map(({ id }) => id);
    expect(found('all')).toEqual(['gym', 'home', 'six']);
    expect(found(3)).toEqual(['gym', 'home']);
    expect(found('home')).toEqual(['home']);
  });

  it('offer no filter that finds nothing', () => {
    expect(filtersOf([program()])).toEqual(['all', 3]);
    expect(filtersOf([])).toEqual(['all']);
  });
});

describe('days of a program', () => {
  it('repeat when there are more trainings: A, B, A', () => {
    expect(weekdaysOfDays(program())).toEqual([[1, 5], [3]]);
  });

  it.each([
    ['a', [], 1],
    ['a', [1], 5],
    ['b', [], 3],
    ['b', [3], 1],
    ['b', [1, 2, 3, 4, 5, 6], 7],
    ['b', [1, 2, 3, 4, 5, 6, 7], null],
    ['unknown', [], 1],
  ] as const)('day %s beside %j goes to %s', (key, taken, expected) => {
    expect(freeWeekday(program(), key, taken)).toBe(expected);
  });

  it('say what most exercises are done with', () => {
    expect(repsOf(program())).toEqual([8, 12]);
    expect(repsOf(program({ days: [{ key: 'a', name: 'A', items: [item(null)] }] }))).toBeNull();
  });

  it('become items of a plan', () => {
    const base = newItem({ id: 'x', exerciseId: 'e', setType: 'weight_reps' });
    expect(toPlanItem(item([5, 8]), base)).toEqual({
      ...base,
      sets: 4,
      reps: [5, 8],
      durationS: null,
      restS: 90,
      isUnilateral: true,
    });
  });
});
