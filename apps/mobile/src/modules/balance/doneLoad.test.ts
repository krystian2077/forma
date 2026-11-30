import { setUpHistory } from '@/features/history/testing/setUpHistory';

import { doneLoad } from './doneLoad';

const known = new Map([
  ['row', { primaryMuscles: ['lats'] as const, secondaryMuscles: ['biceps'] as const }],
  ['split', { primaryMuscles: ['quads'] as const, secondaryMuscles: [] }],
]);

it('counts seven days, ending with the last workout', () => {
  const { repository, addWorkout } = setUpHistory();
  addWorkout('old', { date: '2026-11-01', sets: { row: [[40, 10]] } });
  addWorkout('first', {
    date: '2026-11-02',
    sets: {
      row: [
        [40, 10],
        [40, 9],
      ],
    },
  });
  addWorkout('last', { date: '2026-11-08', sets: { row: [[40, 10]] } });
  expect(doneLoad(repository, known)).toEqual([
    { main: ['lats'], helping: ['biceps'], sets: 1 },
    { main: ['lats'], helping: ['biceps'], sets: 2 },
  ]);
});

it('two sides are one set, and what nobody knows is left out', () => {
  const { repository, addWorkout } = setUpHistory();
  addWorkout('a', {
    date: '2026-11-02',
    sets: {
      split: [
        [20, 10, 'left'],
        [20, 10, 'right'],
      ],
      unknown: [[1, 1]],
    },
  });
  expect(doneLoad(repository, known).filter(({ sets }) => sets > 0)).toHaveLength(1);
});

it('warm-ups do not count', () => {
  const set = { place: 'p', isWarmup: false };
  const repository = {
    workouts: () => setUpWithOne().repository.workouts(),
    exercisesOf: () => [{ exerciseId: 'row', sets: [set, { place: 'w', isWarmup: true }] }],
  };
  expect(doneLoad(repository as unknown as Parameters<typeof doneLoad>[0], known)).toEqual([
    { main: ['lats'], helping: ['biceps'], sets: 1 },
  ]);
});

it('without workouts there is nothing', () => {
  expect(doneLoad(setUpHistory().repository, known)).toEqual([]);
});

function setUpWithOne() {
  const world = setUpHistory();
  world.addWorkout('a', { date: '2026-11-02', sets: { row: [[40, 10]] } });
  return world;
}
