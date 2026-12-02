import { minutesOf, shorter } from './shorter';

const exercise = (name: string, plannedSets: number, isCompound: boolean) => ({
  name,
  plannedSets,
  rest: null as number | null,
  isCompound,
});
const DAY = [
  exercise('squat', 4, true),
  exercise('rdl', 3, true),
  exercise('leg press', 3, true),
  exercise('curl', 3, false),
  exercise('calves', 3, false),
];
const told = (minutes: number) =>
  shorter(DAY, { minutes }).map(({ name, plannedSets }) => `${name} ${plannedSets}`);

it('a day that fits stays as it is', () => {
  expect(shorter(DAY, { minutes: 90 })).toBe(DAY);
});

it('takes sets from the long and light ones first, then whole exercises from the end', () => {
  expect(minutesOf(DAY)).toBeGreaterThan(45);
  expect(told(45)).toEqual(['squat 3', 'rdl 3', 'leg press 2', 'curl 2', 'calves 2']);
  expect(told(30)).toEqual(['squat 2', 'rdl 2', 'leg press 2']);
});

it.each([20, 25, 30, 40, 45, 60])(
  'fits into %i minutes, or as close as two exercises allow',
  (minutes) => {
    const found = shorter(DAY, { minutes });
    expect(minutesOf(found) <= minutes || found.length === 2).toBe(true);
    expect(found.length).toBeGreaterThanOrEqual(2);
    expect(found.every(({ plannedSets }) => plannedSets >= 2)).toBe(true);
  },
);

it('keeps the rest the plan gives', () => {
  const short = [exercise('a', 3, true), exercise('b', 3, false)].map((one) => ({
    ...one,
    rest: 60,
  }));
  expect(minutesOf(short)).toBe(5 + (6 * 100) / 60);
});

it('counts the rest the person set, where the plan gives none', () => {
  expect(minutesOf(DAY, 60)).toBeLessThan(minutesOf(DAY));
  expect(shorter(DAY, { minutes: 45, setting: 60 })).toBe(DAY);
});
