import { isAbandoned } from './abandoned';

const HOUR = 3_600_000;

describe('a forgotten workout', () => {
  it.each([
    [0, false],
    [5.9, false],
    [6, false],
    [6.1, true],
    [40, true],
    [-1, false],
  ])('%d hours after the last set: %s', (hours, expected) => {
    expect(isAbandoned(1_000_000, new Date(1_000_000 + hours * HOUR))).toBe(expected);
  });
});
