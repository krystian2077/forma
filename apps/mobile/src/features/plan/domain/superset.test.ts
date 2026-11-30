import { newItem, type PlanDay } from './planDay';
import { canJoin, join, labelIn, split, tidy } from './superset';

const day = (...marks: (string | null)[]): PlanDay => ({
  id: 'day',
  name: 'Góra',
  weekdays: [],
  items: marks.map((superset, index) => ({
    ...newItem({ id: `${index}`, exerciseId: `e${index}`, setType: 'weight_reps' }),
    superset,
  })),
});
const told = ({ items }: PlanDay) => items.map(({ superset }) => superset ?? '-').join('');

describe('joining', () => {
  it.each([
    [['-', '-', '-'], '0', 'AA-'],
    [['-', '-', '-'], '1', '-AA'],
    [['-', '-', '-'], '2', '---'],
    [['A', 'A', '-'], '1', 'AAA'],
    [['-', 'A', 'A'], '0', 'AAA'],
    [['A', 'A', 'B', 'B'], '1', 'AAAA'],
    [['-', '-', 'A', 'A'], '0', 'AABB'],
    [['-', '-'], 'x', '--'],
  ])('%s at %s makes %s', (marks, id, expected) => {
    const before = day(...marks.map((mark) => (mark === '-' ? null : mark)));
    expect(told(join(before, id))).toBe(expected);
  });

  it('what is together already cannot be joined again', () => {
    expect(canJoin(day('A', 'A'), '0')).toBe(false);
    expect(canJoin(day('A', 'A'), '1')).toBe(false);
    expect(canJoin(day('A', 'A', 'B', 'B'), '1')).toBe(true);
    expect(canJoin(day(null, null), '0')).toBe(true);
  });
});

it('splitting takes the whole superset apart, and only that one', () => {
  expect(told(split(day('A', 'A', 'A', 'B', 'B'), '1'))).toBe('---AA');
  expect(told(split(day(null, 'A', 'A'), '0'))).toBe('-AA');
});

describe('tidying', () => {
  it.each([
    [['A', null, 'A'], '---'],
    [['A', 'A', null, 'A', 'A'], 'AA-BB'],
    [['C', 'C', 'B', 'B'], 'AABB'],
    [['A'], '-'],
    [[], ''],
  ])('%s becomes %s', (marks, expected) => {
    expect(told(tidy(day(...marks)))).toBe(expected);
  });

  it('a tidy day stays the same object', () => {
    const before = day('A', 'A', null);
    expect(tidy(before)).toBe(before);
  });
});

it('labels the members in their order', () => {
  const both = day(null, 'A', 'A', 'B', 'B', 'B');
  expect(both.items.map(({ id }) => labelIn(both, id))).toEqual([
    null,
    'A1',
    'A2',
    'B1',
    'B2',
    'B3',
  ]);
  expect(labelIn(day('A'), '0')).toBeNull();
  expect(labelIn(both, 'x')).toBeNull();
});
