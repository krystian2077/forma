import type { Muscle } from '@/core/domain/Muscle';

import { partOfMuscle, PARTS, type Part } from './parts';

/** Sets of one exercise, in a week. */
export interface Effort {
  readonly main: readonly Muscle[];
  readonly helping: readonly Muscle[];
  readonly sets: number;
}

export interface PartLoad {
  readonly part: Part;
  readonly sets: number;
}

export const ENOUGH_SETS = 10;
export const MANY_SETS = 20;

const HELPING = 0.5;

/** What one set gives to a part: the most that any of its muscles gets. */
function shareOf({ main, helping }: Effort, part: Part): number {
  const has = (muscles: readonly Muscle[]) => muscles.some((one) => partOfMuscle(one) === part);
  // The lower back holds nearly every exercise; on its own it is not a training of the back.
  const isOnlyLower = main.every((one) => partOfMuscle(one) !== part || one === 'lower_back');
  if (has(main)) return part === 'back' && isOnlyLower ? HELPING : 1;
  return has(helping) ? HELPING : 0;
}

/** Sets in a week for every part of the body, the most first (docs/09 §7). */
export function loadOf(efforts: readonly Effort[]): readonly PartLoad[] {
  return PARTS.map((part) => {
    const sets = efforts.reduce((sum, effort) => sum + shareOf(effort, part) * effort.sets, 0);
    return { part, sets: Math.round(sets) };
  }).sort((a, b) => b.sets - a.sets);
}

export type Level = 'none' | 'little' | 'enough' | 'much';

export function levelOf(sets: number): Level {
  if (sets === 0) return 'none';
  if (sets < ENOUGH_SETS) return 'little';
  return sets > MANY_SETS ? 'much' : 'enough';
}

export interface MuscleShares {
  readonly main: readonly Muscle[];
  readonly helping: readonly Muscle[];
}

/** For a map: what gets enough, and what gets something. */
export function musclesOf(efforts: readonly Effort[]): MuscleShares {
  const sets = new Map<Muscle, number>();
  const count = (muscle: Muscle, by: number) => sets.set(muscle, (sets.get(muscle) ?? 0) + by);
  for (const { main, helping, sets: all } of efforts) {
    main.forEach((muscle) => count(muscle, all));
    helping.forEach((muscle) => count(muscle, all * HELPING));
  }
  const known = [...sets].filter(([, count_]) => count_ > 0);
  return {
    main: known.filter(([, count_]) => count_ >= ENOUGH_SETS).map(([muscle]) => muscle),
    helping: known.filter(([, count_]) => count_ < ENOUGH_SETS).map(([muscle]) => muscle),
  };
}

export type Insight =
  | { readonly kind: 'none' | 'little' | 'most'; readonly part: Part; readonly sets: number }
  | { readonly kind: 'push' | 'pull'; readonly push: number; readonly pull: number };

const PUSHING: readonly Muscle[] = ['chest', 'shoulders_front', 'shoulders_side', 'triceps'];
const PULLING: readonly Muscle[] = ['lats', 'upper_back', 'shoulders_rear', 'biceps'];
const UNEVEN = 0.25;
const MOST_INSIGHTS = 3;

function pushAndPull(efforts: readonly Effort[]): Insight | null {
  const setsOf = (muscles: readonly Muscle[]) =>
    efforts
      .filter(({ main }) => main.some((one) => muscles.includes(one)))
      .reduce((sum, { sets }) => sum + sets, 0);
  const [push, pull] = [setsOf(PUSHING), setsOf(PULLING)];
  const more = Math.max(push, pull);
  if (more === 0 || Math.abs(push - pull) <= more * UNEVEN) return null;
  return { kind: push > pull ? 'push' : 'pull', push, pull };
}

/** At most three calm sentences, the most important first. */
export function insightsOf(efforts: readonly Effort[]): readonly Insight[] {
  const load = loadOf(efforts);
  const [most] = load;
  if (!most || most.sets === 0) return [];
  const weakest = load.filter(({ sets }) => levelOf(sets) === 'little').at(-1);
  const missing = load.find(({ sets }) => sets === 0);
  const uneven = pushAndPull(efforts);
  const found: Insight[] = [
    ...(weakest ? [{ kind: 'little', ...weakest } as const] : []),
    ...(uneven ? [uneven] : []),
    ...(missing ? [{ kind: 'none', ...missing } as const] : []),
    { kind: 'most', ...most },
  ];
  return found.slice(0, MOST_INSIGHTS);
}
