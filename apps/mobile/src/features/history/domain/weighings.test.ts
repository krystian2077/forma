import { bodyOn, weighingsPrint } from './weighings';

const first = { date: '2026-11-01', grams: 82_000 };
const weighings = [first, { date: '2026-11-16', grams: 80_000 }];

it.each([
  ['2026-10-31', undefined],
  ['2026-11-01', 82_000],
  ['2026-11-15', 82_000],
  ['2026-11-16', 80_000],
  ['2026-12-31', 80_000],
])('on %s the body weighs %p', (date, grams) => {
  expect(bodyOn(weighings, date)).toBe(grams);
});

it('says when the weighings changed', () => {
  const before = weighingsPrint(weighings);
  expect(weighingsPrint([...weighings])).toBe(before);
  expect(weighingsPrint([first, { date: '2026-11-16', grams: 79_000 }])).not.toBe(before);
  expect(weighingsPrint([])).toBe('0:0:');
});
