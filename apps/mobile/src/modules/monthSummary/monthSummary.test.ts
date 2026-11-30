import { countIn, progressIn, totalsOf } from './monthSummary';

const NOVEMBER = { from: '2026-11-01', to: '2026-12-01' };
const lifted = (exerciseId: string, ...points: [date: string, kg: number][]) => ({
  exerciseId,
  points: points.map(([date, kg]) => ({ date, grams: kg * 1000 })),
});

it('compares the best of the month with the best of everything before', () => {
  const all = [
    lifted('row', ['2026-09-01', 50], ['2026-10-31', 40], ['2026-11-01', 52.5], ['2026-12-01', 90]),
    lifted('thrust', ['2026-10-02', 60], ['2026-11-30', 70]),
    lifted('worse', ['2026-10-02', 60], ['2026-11-30', 50]),
    lifted('same', ['2026-10-02', 60], ['2026-11-30', 60]),
    lifted('new', ['2026-11-02', 60], ['2026-11-30', 80]),
    lifted('gone', ['2026-10-02', 60]),
  ];
  expect(progressIn(NOVEMBER, all)).toEqual([
    { exerciseId: 'thrust', change: 10_000 },
    { exerciseId: 'row', change: 2_500 },
  ]);
});

it('names three at most', () => {
  const all = ['a', 'b', 'c', 'd'].map((id, index) =>
    lifted(id, ['2026-10-02', 10], ['2026-11-02', 20 + index]),
  );
  expect(progressIn(NOVEMBER, all).map(({ exerciseId }) => exerciseId)).toEqual(['d', 'c', 'b']);
});

it('counts from the first day to the last', () => {
  expect(countIn(NOVEMBER, ['2026-10-31', '2026-11-01', '2026-11-30', '2026-12-01'])).toBe(2);
});

it('adds up the workouts', () => {
  expect(totalsOf([])).toEqual({ workouts: 0, sets: 0, grams: 0 });
  expect(
    totalsOf([
      { grams: 1, sets: 2 },
      { grams: 10, sets: 20 },
    ]),
  ).toEqual({ workouts: 2, sets: 22, grams: 11 });
});
