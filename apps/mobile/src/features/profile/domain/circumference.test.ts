import {
  changeCircumference,
  changeOf,
  startingCircumference,
  type Circumference,
} from './circumference';

const all: Circumference[] = [
  { date: '2026-11-01', part: 'waist', mm: 820 },
  { date: '2026-11-20', part: 'arm', mm: 330 },
  { date: '2026-12-01', part: 'waist', mm: 805 },
];

it('starts where the part was measured last, or somewhere usual', () => {
  expect(startingCircumference(all, 'waist')).toBe(805);
  expect(startingCircumference(all, 'calf')).toBe(370);
});

it('changes by half a centimetre, within what a body can be', () => {
  expect(changeCircumference(805, 1)).toBe(810);
  expect(changeCircumference(805, -20)).toBe(705);
  expect(changeCircumference(160, -10)).toBe(150);
  expect(changeCircumference(1995, 10)).toBe(2000);
});

it('tells the change only from the second measurement', () => {
  expect(changeOf(all, 'waist')).toEqual({ first: 820, last: 805 });
  expect(changeOf(all, 'arm')).toBeNull();
});
