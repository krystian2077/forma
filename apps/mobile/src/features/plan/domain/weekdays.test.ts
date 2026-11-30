import { weekdayRanges } from './weekdays';

describe('days of the week', () => {
  it.each([
    [[], []],
    [[1], [[1, 1]]],
    [[1, 2, 3, 4, 5], [[1, 5]]],
    [
      [1, 2],
      [
        [1, 1],
        [2, 2],
      ],
    ],
    [
      [5, 1, 3],
      [
        [1, 1],
        [3, 3],
        [5, 5],
      ],
    ],
    [
      [1, 2, 3, 6, 7],
      [
        [1, 3],
        [6, 6],
        [7, 7],
      ],
    ],
    [[1, 1], [[1, 1]]],
  ] as const)('%j', (weekdays, expected) => {
    expect(weekdayRanges(weekdays)).toEqual(expected);
  });
});
