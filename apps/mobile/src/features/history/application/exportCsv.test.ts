import { setUpHistory } from '../testing/setUpHistory';
import { exportCsv } from './exportCsv';

const LABELS = {
  columns: ['Data', 'Trening', 'Ćwiczenie', 'Seria', 'Strona', 'Rozgrzewka', 'kg', 'Powt.'],
  sides: { both: '', left: 'L', right: 'P' },
  warmup: 'tak',
};

const linesOf = (text: string) => text.replace('\ufeff', '').trimEnd().split('\r\n');

it('writes every set, the oldest workout first', () => {
  const { repository, addWorkout } = setUpHistory();
  addWorkout('b', { date: '2026-11-04', sets: { row: [[42.5, 10]], pull: [[null, 8]] } });
  addWorkout('a', {
    date: '2026-11-02',
    sets: {
      split: [
        [20, 10, 'left'],
        [22, 9, 'right'],
      ],
    },
  });
  addWorkout('c', { date: '2026-11-05', status: 'discarded', sets: { row: [[99, 1]] } });
  const text = exportCsv(repository, LABELS);
  expect(text.startsWith('\ufeff')).toBe(true);
  expect(linesOf(text)).toEqual([
    'Data;Trening;Ćwiczenie;Seria;Strona;Rozgrzewka;kg;Powt.',
    '2026-11-02;Góra;name of split;1;L;;20;10;;',
    '2026-11-02;Góra;name of split;1;P;;22;9;;',
    '2026-11-04;Góra;name of row;1;;;42,5;10;;',
    '2026-11-04;Góra;name of pull;1;;;;8;;',
  ]);
});

it.each([
  ['Nogi; pośladki', '"Nogi; pośladki"'],
  ['Moja "góra"', '"Moja ""góra"""'],
  ['=SUM(A1)', "'=SUM(A1)"],
  ['-5', "'-5"],
  ['@cmd', "'@cmd"],
])('a workout called %s stays a text', (name, expected) => {
  const { repository, addWorkout } = setUpHistory();
  addWorkout('a', { date: '2026-11-02', sets: { row: [[40, 10]] } });
  const renamed = {
    workouts: () => repository.workouts().map((workout) => ({ ...workout, name })),
    exercisesOf: (id: string) => repository.exercisesOf(id),
  };
  expect(linesOf(exportCsv(renamed, LABELS))[1]).toContain(expected);
});

it('tells added weight, a band, time and distance apart', () => {
  const { repository, addWorkout } = setUpHistory();
  addWorkout('a', { date: '2026-11-02', sets: { row: [[40, 10]] } });
  const set = { place: 'p', side: 'both', isWarmup: false };
  const sets = [
    { ...set, grams: 10_000, reps: 8, load: 'added' },
    { ...set, grams: 10_000, reps: 8, load: 'band' },
    { ...set, grams: null, reps: 0, seconds: 1200, meters: 2600 },
  ];
  const strange = {
    workouts: () => repository.workouts(),
    exercisesOf: () => [{ name: 'x', sets }],
  };
  const text = exportCsv(strange as unknown as Parameters<typeof exportCsv>[0], LABELS);
  expect(linesOf(text).slice(1)).toEqual([
    '2026-11-02;Góra;x;1;;;10;8;;',
    '2026-11-02;Góra;x;1;;;-10;8;;',
    '2026-11-02;Góra;x;1;;;;;1200;2600',
  ]);
});

it('without workouts there are only the names of columns', () => {
  expect(linesOf(exportCsv(setUpHistory().repository, LABELS))).toHaveLength(1);
});
