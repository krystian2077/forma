import { bestMax, estimatedMax, maxes } from './estimatedMax';
import type { LiftedSet } from './lifts';

it.each([
  [60, 10, 80, 80],
  [100, 5, 116.5, 112.5],
  [47.5, 8, 60, 59],
  [100, 1, 100, 100],
  [50, 12, 70, 72],
])('%s kg × %s is %s by Epley and %s by Brzycki', (...[kg, reps, epley, brzycki]) => {
  const lift = { grams: kg * 1000, reps };
  expect(estimatedMax(lift, 'epley')).toBe(epley * 1000);
  expect(estimatedMax(lift, 'brzycki')).toBe(brzycki * 1000);
});

it.each([
  [50_000, 13],
  [50_000, 0],
  [0, 8],
])('%s g × %s says nothing', (grams, reps) => {
  expect(estimatedMax({ grams, reps }, 'epley')).toBeNull();
});

it('of added weight is of the body and the belt together', () => {
  // +10 kg × 5 with 80 kg of body: 90 kg × 5.
  expect(estimatedMax({ grams: 10_000, reps: 5, body: 80_000 }, 'epley')).toBe(105_000);
  expect(estimatedMax({ grams: 0, reps: 5, body: 80_000 }, 'epley')).toBe(93_500);
});

it('takes the best of many, whichever set it was', () => {
  const lifts = [
    { grams: 60_000, reps: 5 },
    { grams: 55_000, reps: 10 },
    { grams: 70_000, reps: 20 },
  ];
  expect(bestMax(lifts, 'epley')).toBe(73_500);
  expect(bestMax([], 'epley')).toBeNull();
});

it('goes workout by workout, without warm-ups and without those that say nothing', () => {
  const set = (sessionId: string, grams: number, reps: number): LiftedSet => ({
    id: `${sessionId}${grams}${reps}`,
    sessionId,
    startedAt: 0,
    date: '2026-11-02',
    place: `${sessionId}${grams}${reps}`,
    position: 0,
    side: 'both',
    isWarmup: false,
    grams,
    reps,
  });
  const sets = [
    set('a', 60_000, 10),
    { ...set('a', 90_000, 10), isWarmup: true },
    set('b', 60_000, 20),
    set('c', 70_000, 10),
  ];
  expect(maxes(sets, 'epley')).toEqual([80_000, 93_500]);
});
