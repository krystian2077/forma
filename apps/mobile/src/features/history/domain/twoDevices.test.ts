import { performances } from './lifts';

describe('two devices that saved a set in the same place', () => {
  it('count as two in the history', () => {
    const set = {
      id: 'a',
      sessionId: 's',
      startedAt: 1,
      date: '2026-11-30',
      place: 'p',
      position: 0,
      side: 'both' as const,
      isWarmup: false,
      grams: 45_000,
      reps: 12,
    };
    const all = performances([set, { ...set, id: 'b', reps: 9 }]);
    expect(all.map(({ whole, totalReps }) => [whole?.reps, totalReps])).toEqual([
      [12, 12],
      [9, 9],
    ]);
  });

  it('two whole pairs of sides stay two sets', () => {
    const side = (id: string, which: 'left' | 'right', reps: number) => ({
      id,
      sessionId: 's',
      startedAt: 1,
      date: '2026-11-30',
      place: 'p',
      position: 0,
      side: which,
      isWarmup: false,
      grams: 20_000,
      reps,
    });
    const all = performances([
      side('a', 'left', 10),
      side('b', 'right', 9),
      side('c', 'left', 8),
      side('d', 'right', 7),
    ]);
    expect(all.map(({ whole }) => whole?.reps)).toEqual([9, 7]);
  });
});
