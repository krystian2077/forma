import { RESERVES, reserveOf, rpeOf } from './Reserve';

it('is kept as RPE in tenths and read back', () => {
  expect(RESERVES.map(rpeOf)).toEqual([100, 90, 80, 70, 60]);
  for (const reserve of RESERVES) expect(reserveOf(rpeOf(reserve))).toBe(reserve);
});

it('reads RPE of other apps on its own scale', () => {
  expect(reserveOf(85)).toBe(2);
  expect(reserveOf(50)).toBe(4);
  expect(reserveOf(110)).toBeNull();
  expect(reserveOf(null)).toBeNull();
  expect(reserveOf(undefined)).toBeNull();
});
