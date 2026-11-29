import { stepOf, targetOf } from './reorder';

describe('dragging a row', () => {
  it.each([
    [0, 0, 0],
    [0, 24, 0],
    [0, 26, 1],
    [0, 126, 3],
    [2, -26, 1],
    [2, -500, 0],
    [2, 500, 4],
  ])('from %i by %i points ends at %i', (from, distance, to) => {
    expect(targetOf({ from, distance, height: 50, count: 5 })).toBe(to);
  });

  it('goes nowhere before the rows are measured', () => {
    expect(targetOf({ from: 2, distance: 100, height: 0, count: 5 })).toBe(2);
  });

  it.each([
    ['down', 1, 3, [0, 0, -1, -1, 0]],
    ['up', 3, 1, [0, 1, 1, 0, 0]],
    ['nowhere', 2, 2, [0, 0, 0, 0, 0]],
  ])('%s: the others make room', (...[, from, to, expected]) => {
    expect([0, 1, 2, 3, 4].map((index) => stepOf(index, from, to))).toEqual(expected);
  });
});
