import type { Muscle } from '@/core/domain/Muscle';

import { readinessOf, type Effort } from './readiness';

const HOUR = 3_600_000;
const NOW = 1000 * HOUR;
const effort = (hoursAgo: number, sets: number, ...muscles: Muscle[]): Effort => ({
  endedAt: NOW - hoursAgo * HOUR,
  sets,
  muscles,
});
const resting = (...efforts: Effort[]) => readinessOf(efforts, NOW).resting;

it('without workouts everything is ready', () => {
  expect(readinessOf([], NOW).ready).toHaveLength(19);
  expect(resting()).toEqual([]);
});

it.each([
  [0, ['chest', 'triceps']],
  [47.9, ['chest', 'triceps']],
  [48, []],
])('a muscle trained %s h ago', (hours, expected) => {
  expect(resting(effort(hours, 3, 'chest', 'triceps'))).toEqual(expected);
});

it('every muscle is either ready or resting', () => {
  const { ready, resting: rest } = readinessOf([effort(3, 3, 'chest', 'abs')], NOW);
  expect(new Set([...ready, ...rest]).size).toBe(19);
  expect(ready).not.toContain('abs');
});

it.each([
  [12, 60, []],
  [13, 60, ['quads']],
  [13, 71.9, ['quads']],
  [13, 72, []],
])('legs after %s sets, %s h ago', (sets, hours, expected) => {
  expect(resting(effort(hours, sets, 'quads'))).toEqual(expected);
});

it('counts all the legs of one workout together, but not of two', () => {
  expect(resting(effort(60, 7, 'quads'), effort(60, 7, 'hamstrings'))).toEqual([
    'quads',
    'hamstrings',
  ]);
  expect(resting(effort(60, 7, 'quads'), effort(50, 7, 'hamstrings'))).toEqual([]);
});

it('a long workout of the chest is not longer than two days', () => {
  expect(resting(effort(50, 20, 'chest'))).toEqual([]);
});

it('an exercise without a working set tires nothing', () => {
  expect(resting(effort(1, 0, 'chest'))).toEqual([]);
});
