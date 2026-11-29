import type { LiftedSet } from '../lifts';

interface Extra {
  readonly side?: LiftedSet['side'];
  readonly isWarmup?: boolean;
  /** The other side of the set before. */
  readonly samePosition?: boolean;
}

interface Sketch extends Extra {
  readonly grams: number | null;
  readonly reps: number;
}

export const liftedSet = (kg: number | null, reps: number, extra: Extra = {}): Sketch => ({
  grams: kg === null ? null : kg * 1000,
  reps,
  ...extra,
});

/** Workouts one after another, a week apart: s0, s1, … */
export function history(...sessions: Sketch[][]): LiftedSet[] {
  return sessions.flatMap((sets, session) => {
    let position = -1;
    return sets.map(({ samePosition, ...sketch }, index) => {
      if (!samePosition) position += 1;
      return {
        id: `s${session}-${index}`,
        sessionId: `s${session}`,
        startedAt: session * 7 * 86_400_000,
        date: `2026-01-${String(1 + session).padStart(2, '0')}`,
        place: `s${session}:${sketch.isWarmup ? 'warmup' : 'work'}:${position}`,
        position,
        side: 'both' as const,
        isWarmup: false,
        ...sketch,
      };
    });
  });
}
