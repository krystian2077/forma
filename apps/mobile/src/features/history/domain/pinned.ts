import type { LiftedSet } from './lifts';

export const MOST_PINNED = 3;
export const PINNED_MEASURES = ['weight', 'volume'] as const;
export type PinnedMeasure = (typeof PINNED_MEASURES)[number];

export interface Pinned {
  readonly exerciseIds: readonly string[];
  readonly measure: PinnedMeasure;
}

/** What is kept with the card may come from a newer version of the app. */
export function parsePinned(config: Readonly<Record<string, unknown>>): Pinned {
  const { exerciseIds, measure } = config;
  const ids = Array.isArray(exerciseIds) ? exerciseIds : [];
  return {
    exerciseIds: [...new Set(ids.filter((id) => typeof id === 'string'))].slice(0, MOST_PINNED),
    measure: PINNED_MEASURES.find((one) => one === measure) ?? 'weight',
  };
}

/** Pins or lets go; with three pinned nothing more fits. */
export function togglePinned(ids: readonly string[], id: string): readonly string[] {
  if (ids.includes(id)) return ids.filter((one) => one !== id);
  return ids.length < MOST_PINNED ? [...ids, id] : ids;
}

/** What was lifted in every workout, the oldest first. */
export function volumes(sets: readonly LiftedSet[]): readonly number[] {
  const bySession = new Map<string, number>();
  for (const { sessionId, isWarmup, grams, reps } of sets) {
    if (isWarmup) continue;
    bySession.set(sessionId, (bySession.get(sessionId) ?? 0) + (grams ?? 0) * reps);
  }
  return [...bySession.values()];
}
