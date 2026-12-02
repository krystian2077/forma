import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import type { Muscle } from '@/core/domain/Muscle';

import { generatePlan } from './generator';
import { exactMinutesOf } from './planDay';
import { DAY_COUNTS, LIMITS, MINUTES, type PlanRequest, type PoolExercise } from './planRequest';
import { loadOf } from './testing/partLoad';

const CONTENT = path.resolve(__dirname, '../../../../../../content/exercises');

interface Stored {
  readonly equipment: string;
  readonly primary_muscles: readonly Muscle[];
  readonly secondary_muscles: readonly Muscle[];
  readonly mechanic: string;
  readonly level: string;
  readonly default_set_type: string;
  readonly popularity: number;
}

const POOL: readonly PoolExercise[] = readdirSync(CONTENT).map((file) => {
  const data = JSON.parse(readFileSync(path.join(CONTENT, file), 'utf8')) as Stored;
  return {
    key: path.basename(file, '.json'),
    equipment: data.equipment,
    primaryMuscles: data.primary_muscles,
    secondaryMuscles: data.secondary_muscles,
    isCompound: data.mechanic === 'compound',
    level: data.level,
    setType: data.default_set_type,
    popularity: data.popularity,
  };
});

const GYM = ['barbell', 'ez_bar', 'smith', 'dumbbell', 'cable', 'machine', 'band', 'kettlebell'];
const GOALS = ['strength', 'physique', 'fitness'] as const;
const request = (changes: Partial<PlanRequest> = {}): PlanRequest => ({
  days: 4,
  minutes: 60,
  goal: 'physique',
  priority: [],
  equipment: GYM,
  limits: [],
  ...changes,
});
const plan = (changes: Partial<PlanRequest> = {}) => generatePlan(POOL, request(changes));
const keys = (changes: Partial<PlanRequest> = {}) =>
  plan(changes).days.flatMap(({ items }) => items.map(({ exercise }) => exercise));

const everything = DAY_COUNTS.flatMap((days) =>
  MINUTES.flatMap((minutes) => GOALS.map((goal) => ({ days, minutes, goal }))),
);

/** Two short days cannot hold ten sets of every part: there the time wins, and says so. */
const isTooShort = ({ days, minutes, goal }: Partial<PlanRequest>) =>
  goal === 'physique' && (days ?? 0) * (minutes ?? 0) <= 120;
const onlyVolume = (broken: readonly string[]) =>
  broken.filter((code) => !/^(volume|frequency)/.test(code));

describe('every plan for a gym keeps the rules of ready-made plans', () => {
  it.each(everything)('%j', (one) => {
    const { broken } = plan(one);
    expect(isTooShort(one) ? onlyVolume(broken) : broken).toEqual([]);
  });
});

describe('the time one has', () => {
  it.each(everything)('%j: no day is longer', (one) => {
    for (const equipment of [GYM, ['dumbbell'], ['machine', 'cable']]) {
      for (const { items } of plan({ ...one, equipment }).days) {
        const day = items.map(({ sets, restS }) => ({ sets, restS }));
        expect(exactMinutesOf(day)).toBeLessThanOrEqual(one.minutes);
      }
    }
  });
});

const SETS: readonly (readonly [string, readonly string[]])[] = [
  ['only dumbbells', ['dumbbell']],
  ['barbells and dumbbells', ['barbell', 'ez_bar', 'dumbbell']],
  ['only machines and cables', ['machine', 'cable']],
  ['machines without cables', ['machine', 'smith']],
  ['nothing at all', []],
];

describe.each(SETS)('with %s', (_name, equipment) => {
  it.each(everything)('%j', (one) => {
    const { days, broken } = plan({ ...one, equipment });
    const used = new Set(days.flatMap(({ items }) => items.map(({ exercise }) => exercise)));
    for (const key of used) {
      const found = POOL.find((exercise) => exercise.key === key);
      expect(['bodyweight', ...equipment]).toContain(found?.equipment);
    }
    // Where there is nothing to lift, the volume may be out of reach, but never the shape.
    const serious = broken.filter((code) => !/^(volume|frequency|push_pull)/.test(code));
    expect(serious).toEqual([]);
    if (equipment.length > 0) expect(isTooShort(one) ? onlyVolume(broken) : broken).toEqual([]);
  });
});

describe('the shape of a plan', () => {
  it.each(everything)('%j has the days and exercises one asked for', ({ days, minutes, goal }) => {
    const found = plan({ days, minutes, goal }).days;
    expect(found).toHaveLength(days);
    expect(new Set(found.map(({ weekday }) => weekday)).size).toBe(days);
    for (const { items } of found) {
      expect(items.length).toBeGreaterThanOrEqual(3);
      expect(items.length).toBeLessThanOrEqual(6);
      expect(new Set(items.map(({ exercise }) => exercise)).size).toBe(items.length);
      for (const { sets, reps } of items) {
        expect(sets).toBeGreaterThanOrEqual(2);
        expect(sets).toBeLessThanOrEqual(5);
        expect(reps[0]).toBeLessThan(reps[1]);
      }
    }
  });

  it('is the same for the same request', () => {
    expect(plan()).toEqual(plan());
  });

  it('puts compound exercises first', () => {
    const compound = new Set(POOL.filter((one) => one.isCompound).map(({ key }) => key));
    for (const { items } of plan({ days: 5, minutes: 90 }).days) {
      const order = items.map(({ exercise }) => compound.has(exercise));
      expect(order).toEqual([...order].sort((a, b) => Number(b) - Number(a)));
    }
  });

  it('names days that repeat with letters', () => {
    const names = (changes: Partial<PlanRequest>) =>
      plan(changes).days.map(({ kind, letter }) => `${kind}${letter}`);
    expect(names({ days: 4 })).toEqual(['upperA', 'lowerA', 'upperB', 'lowerB']);
    expect(names({ days: 5 })).toEqual(['upper', 'lower', 'push', 'pull', 'legs']);
    expect(names({ days: 5, priority: ['glutes'] })).toEqual([
      'glutesA',
      'upperA',
      'legs',
      'upperB',
      'glutesB',
    ]);
  });

  it('a second day of the same kind has other exercises', () => {
    const [first, , third] = plan({ days: 4 }).days;
    const common = first?.items.filter(({ exercise }) =>
      third?.items.some((other) => other.exercise === exercise),
    );
    expect(common?.length ?? 9).toBeLessThanOrEqual(1);
  });

  it.each([
    ['strength', [4, 6], 180],
    ['physique', [8, 12], 150],
    ['fitness', [10, 15], 60],
  ] as const)('%s decides about repetitions and rest', (goal, reps, rest) => {
    const first = plan({ goal }).days[0]?.items[0];
    expect(first).toMatchObject({ reps, restS: rest });
  });

  it('longer workouts have more exercises', () => {
    const size = (minutes: PlanRequest['minutes']) => keys({ minutes, goal: 'fitness' }).length;
    expect(size(45)).toBeLessThan(size(60));
    expect(size(60)).toBeLessThan(size(90));
  });
});

describe('what one cares about', () => {
  it.each(['glutes', 'back', 'legs', 'shoulders', 'chest'] as const)('%s gets more', (part) => {
    for (const days of [3, 4, 5, 6] as const) {
      const without = loadOf(plan({ days }), POOL, part);
      const wanted = loadOf(plan({ days, priority: [part] }), POOL, part);
      expect(wanted).toBeGreaterThanOrEqual(Math.min(13, without));
      expect(wanted).toBeGreaterThanOrEqual(13);
      expect(plan({ days, priority: [part] }).broken).toEqual([]);
    }
  });
});

describe('without any equipment', () => {
  it.each(DAY_COUNTS)('%i days need no bar, rings or parallel bars', (days) => {
    for (const goal of GOALS) {
      const names = keys({ days, goal, equipment: [] });
      expect(names.filter((key) => /pull_up|chin_up|^dip$|hanging|inverted_row/.test(key))).toEqual(
        [],
      );
    }
  });
});

describe('limits', () => {
  it.each([
    ['knees', /squat|lunge|step_up|step_down|jump|burpee|reverse_nordic/],
    // Hinges with any equipment (audit 2.12): a dumbbell RDL is the same movement.
    ['back', /deadlift|rdl|good_morning|rack_pull|barbell_row|back_squat|swing/],
    ['shoulders', /overhead_press|shoulder_press|arnold|upright_row|pike|dip/],
  ] as const)('with %s nothing of that kind', (limit, forbidden) => {
    for (const days of DAY_COUNTS) {
      for (const goal of GOALS) {
        const found = plan({ days, goal, minutes: 90, limits: [limit] });
        const names = found.days.flatMap(({ items }) => items.map(({ exercise }) => exercise));
        expect(names.filter((key) => forbidden.test(key))).toEqual([]);
        expect(found.broken).toEqual([]);
      }
    }
  });

  it('all of them at once still give a plan', () => {
    expect(plan({ limits: LIMITS }).broken).toEqual([]);
  });
});

it('nothing advanced and nothing that cannot be counted', () => {
  const hard = new Set(
    POOL.filter(
      ({ level, setType }) => level === 'advanced' || setType === 'time' || setType === 'cardio',
    ).map(({ key }) => key),
  );
  const used = everything.flatMap((one) => keys({ ...one, minutes: 90 }));
  expect(used.filter((key) => hard.has(key))).toEqual([]);
});

it('is ready within a moment, whatever one asks for', () => {
  const times = DAY_COUNTS.map((days) => {
    const start = performance.now();
    plan({ days, minutes: 45, priority: ['glutes', 'back'], equipment: ['dumbbell'] });
    return performance.now() - start;
  });
  expect(Math.max(...times)).toBeLessThan(1500);
});
