import { halved } from './lighter';

describe('a lighter week', () => {
  it.each([
    [1, 1],
    [2, 1],
    [3, 2],
    [4, 2],
    [5, 3],
    [0, 1],
  ])('makes %s planned sets %s', (sets, lighter) => {
    expect(halved(sets)).toBe(lighter);
  });
});
