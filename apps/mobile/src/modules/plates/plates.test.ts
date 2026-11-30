import { grouped, loadingOf } from './plates';

const BAR = 20_000;
const told = (kg: number, bar = BAR) => {
  const loading = loadingOf(Math.round(kg * 1000), bar);
  return loading
    ? `${loading.perSide.map((plate) => plate / 1000).join('+')} = ${loading.totalG / 1000}`
    : null;
};

it.each([
  [19.9, null],
  [20, ' = 20'],
  [22.5, '1.25 = 22.5'],
  [60, '20 = 60'],
  [62.5, '20+1.25 = 62.5'],
  [100, '25+15 = 100'],
  [182.5, '25+25+25+5+1.25 = 182.5'],
  // Nothing smaller than 1,25: the nearest one below.
  [61, '20 = 60'],
  [22.49, ' = 20'],
])('%s kg', (kg, expected) => {
  expect(told(kg)).toBe(expected);
});

it('another bar', () => {
  expect(told(60, 15_000)).toBe('20+2.5 = 60');
  expect(told(16, 15_000)).toBe(' = 15');
});

it('never puts on more than asked, and never less than it could', () => {
  for (let grams = BAR; grams <= 250_000; grams += 250) {
    const total = loadingOf(grams, BAR)?.totalG ?? 0;
    expect(total).toBeLessThanOrEqual(grams);
    expect(grams - total).toBeLessThan(2 * 1_250);
  }
});

it('counts equal plates', () => {
  expect(grouped([25_000, 25_000, 5_000])).toEqual([
    [25_000, 2],
    [5_000, 1],
  ]);
  expect(grouped([])).toEqual([]);
});
