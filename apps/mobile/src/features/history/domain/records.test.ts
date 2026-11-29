import { history, liftedSet as set } from './testing/liftedSets';
import { performances } from './lifts';
import { recordsOf } from './records';

const recordsIn = (...sessions: Parameters<typeof history>) =>
  recordsOf(performances(history(...sessions)));
const events = (...sessions: Parameters<typeof history>) =>
  recordsIn(...sessions).events.map(
    ({ kind, grams, reps, sessionId }) => `${sessionId} ${kind} ${grams / 1000}×${reps}`,
  );

describe('a weight record', () => {
  it('is never the first workout: that one is the starting point', () => {
    expect(events([set(40, 10), set(45, 8)])).toEqual([]);
    expect(recordsIn([set(40, 10), set(45, 8)]).heaviest).toMatchObject({ grams: 45_000, reps: 8 });
  });

  it('is more kilograms than ever before', () => {
    expect(events([set(45, 10)], [set(47.5, 6)])).toEqual(['s1 weight 47.5×6']);
  });

  it('belongs to the earlier one when equal', () => {
    const { heaviest } = recordsIn([set(45, 8)], [set(45, 8)]);
    expect(heaviest?.sessionId).toBe('s0');
    expect(events([set(45, 8)], [set(45, 8)])).toEqual([]);
  });

  it('is counted once in a workout, with its heaviest set', () => {
    expect(events([set(40, 8)], [set(42.5, 8), set(45, 8), set(45, 9)])).toEqual([
      's1 weight 45×8',
    ]);
  });

  it('needs one repetition', () => {
    expect(events([set(45, 8)], [set(60, 0), set(45, 8)])).toEqual([]);
  });

  it('does not come from a warm-up', () => {
    expect(events([set(45, 8)], [set(60, 5, { isWarmup: true }), set(45, 8)])).toEqual([]);
  });

  it('a workout of warm-ups alone is not the starting point', () => {
    expect(events([set(20, 8, { isWarmup: true })], [set(45, 8)])).toEqual([]);
  });

  it('may be broken again, and every time is remembered', () => {
    expect(events([set(40, 8)], [set(42.5, 8)], [set(45, 8)])).toEqual([
      's1 weight 42.5×8',
      's2 weight 45×8',
    ]);
  });
});

describe('a record of repetitions', () => {
  it('is more of them with a weight used in an earlier workout', () => {
    expect(events([set(45, 8)], [set(45, 10)])).toEqual(['s1 reps 45×10']);
  });

  it('does not come from a weight that is new today', () => {
    expect(events([set(45, 8)], [set(40, 8), set(40, 12)])).toEqual([]);
  });

  it('is counted once for a weight', () => {
    expect(events([set(45, 8)], [set(45, 9), set(45, 11), set(45, 10)])).toEqual(['s1 reps 45×11']);
  });

  it('compares with the best ever, not with the last time', () => {
    expect(events([set(45, 10)], [set(45, 8)], [set(45, 9)])).toEqual([]);
  });

  it('may come together with a weight record', () => {
    expect(events([set(45, 8)], [set(45, 9), set(50, 3)])).toEqual([
      's1 weight 50×3',
      's1 reps 45×9',
    ]);
  });

  it('is the only kind when there is no weight', () => {
    expect(events([set(null, 10)], [set(null, 12)])).toEqual(['s1 reps 0×12']);
    expect(recordsIn([set(null, 10)]).heaviest).toBeNull();
  });

  it('lists the best of every weight, the heaviest first, the earlier of two equal', () => {
    const { most } = recordsIn([set(40, 12), set(45, 8)], [set(45, 8), set(40, 10)]);
    expect(most.map(({ grams, reps, sessionId }) => [grams, reps, sessionId])).toEqual([
      [45_000, 8, 's0'],
      [40_000, 12, 's0'],
    ]);
  });
});

describe('an exercise done one side at a time', () => {
  const both = (left: [number, number], right: [number, number]) => [
    set(...left, { side: 'left' }),
    set(...right, { side: 'right', samePosition: true }),
  ];

  it('has the record of the weaker side', () => {
    const { heaviest } = recordsIn(both([20, 10], [17.5, 12]));
    expect(heaviest).toMatchObject({ grams: 17_500, reps: 12 });
  });

  it('with equal kilograms the weaker side has fewer repetitions', () => {
    expect(recordsIn(both([20, 10], [20, 8])).heaviest).toMatchObject({ reps: 8 });
  });

  it('a stronger side alone breaks nothing', () => {
    expect(events(both([20, 10], [20, 10]), both([25, 10], [20, 10]))).toEqual([]);
  });

  it('has a record of each side as well', () => {
    const { sides } = recordsIn(both([20, 10], [20, 10]), both([25, 10], [22.5, 10]));
    expect(sides.left).toMatchObject({ grams: 25_000 });
    expect(sides.right).toMatchObject({ grams: 22_500 });
  });

  it('half a set counts for its side, not for the exercise', () => {
    const { heaviest, sides } = recordsIn([set(20, 10, { side: 'left' })]);
    expect(heaviest).toBeNull();
    expect(sides.left).toMatchObject({ grams: 20_000 });
    expect(sides.right).toBeNull();
  });
});

describe('the points of a chart', () => {
  it('hold the best set of a workout and the most repetitions in it', () => {
    const { points } = recordsIn([set(45, 8), set(40, 12)], [set(45, 9)]);
    expect(points).toMatchObject([
      { sessionId: 's0', grams: 45_000, reps: 8, mostReps: 12 },
      { sessionId: 's1', grams: 45_000, reps: 9, mostReps: 9 },
    ]);
  });

  it('take the earlier of two equal sets', () => {
    expect(recordsIn([set(45, 8), set(45, 8)]).points).toMatchObject([{ setId: 's0-0' }]);
  });

  it('leave out a workout without a working set', () => {
    expect(recordsIn([set(20, 8, { isWarmup: true })], [set(45, 8)]).points).toHaveLength(1);
  });
});

describe('any history', () => {
  const pick = (seed: number, max: number) => Math.floor(Math.abs(Math.sin(seed) * 10_000)) % max;
  const random = (seed: number) =>
    Array.from({ length: 8 }, (_, session) =>
      Array.from({ length: 1 + pick(seed + session, 4) }, (_unused, index) =>
        set(40 + 2.5 * pick(seed * 7 + session * 13 + index, 5), pick(seed + session + index, 13), {
          isWarmup: pick(seed + index, 6) === 0,
        }),
      ),
    );

  it.each(Array.from({ length: 60 }, (_, seed) => seed + 1))(
    'never lets a later workout change an earlier record (%i)',
    (seed) => {
      const sessions = random(seed);
      const all = recordsIn(...sessions).events;
      sessions.forEach((_, count) => {
        const known = recordsIn(...sessions.slice(0, count)).events;
        expect(all.slice(0, known.length)).toEqual(known);
      });
    },
  );
});
