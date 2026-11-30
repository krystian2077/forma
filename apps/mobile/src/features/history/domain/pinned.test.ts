import type { LiftedSet } from './lifts';
import { parsePinned, togglePinned, volumes } from './pinned';

it.each([
  [{}, [], 'weight'],
  [{ exerciseIds: ['a', 'b'], measure: 'volume' }, ['a', 'b'], 'volume'],
  [{ exerciseIds: ['a', 'a', 'b', 'c', 'd'] }, ['a', 'b', 'c'], 'weight'],
  [{ exerciseIds: [1, null, 'a'], measure: 'speed' }, ['a'], 'weight'],
  [{ exerciseIds: 'a', measure: 3 }, [], 'weight'],
])('%j', (config, exerciseIds, measure) => {
  expect(parsePinned(config)).toEqual({ exerciseIds, measure });
});

it('pins at the end, lets go, and stops at three', () => {
  expect(togglePinned(['a'], 'b')).toEqual(['a', 'b']);
  expect(togglePinned(['a', 'b'], 'a')).toEqual(['b']);
  expect(togglePinned(['a', 'b', 'c'], 'd')).toEqual(['a', 'b', 'c']);
  expect(togglePinned(['a', 'b', 'c'], 'c')).toEqual(['a', 'b']);
});

it('the volume is of working sets, workout by workout', () => {
  const set = (sessionId: string, grams: number | null, reps: number) =>
    ({ sessionId, grams, reps, isWarmup: false }) as LiftedSet;
  expect(
    volumes([
      { ...set('a', 20, 5), isWarmup: true },
      set('a', 40, 10),
      set('a', 40, 8),
      set('b', null, 12),
    ]),
  ).toEqual([720, 0]);
});
