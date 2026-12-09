import { dailyWeights } from './dailyWeights';

const at = (text: string) => new Date(text);

describe('weights from Apple Health', () => {
  it('keep the last weighing of a day, in whole grams, the oldest day first', () => {
    expect(
      dailyWeights([
        { at: at('2026-12-02T07:00:00'), kg: 61.2345 },
        { at: at('2026-12-01T07:00:00'), kg: 62 },
        { at: at('2026-12-02T21:00:00'), kg: 61.5 },
      ]),
    ).toEqual([
      { date: '2026-12-01', grams: 62_000 },
      { date: '2026-12-02', grams: 61_500 },
    ]);
  });

  it('leave out what no person weighs', () => {
    expect(
      dailyWeights([
        { at: at('2026-12-01T07:00:00'), kg: 0.5 },
        { at: at('2026-12-02T07:00:00'), kg: 900 },
        { at: at('2026-12-03T07:00:00'), kg: Number.NaN },
      ]),
    ).toEqual([]);
  });
});
