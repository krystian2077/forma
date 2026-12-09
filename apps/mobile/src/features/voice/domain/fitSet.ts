import type { Heard } from './parseSetUtterance';

/** What the current set takes; a set of time or distance is not said aloud. */
export interface SetNeeds {
  readonly kg: boolean;
  readonly reps: boolean;
}

export type Fitted =
  | { readonly kind: 'ready'; readonly grams: number | null; readonly reps: number }
  | {
      readonly kind: 'missing';
      readonly field: 'kg' | 'reps';
      readonly grams: number | null;
      readonly reps: number | null;
    }
  | { readonly kind: 'repeat' }
  | { readonly kind: 'skip' }
  | { readonly kind: 'unclear' };

const UNCLEAR: Fitted = { kind: 'unclear' };

const asReps = (value: number | null): number | null =>
  value !== null && Number.isInteger(value) && value > 0 ? value : null;

function withoutWeight(grams: number | null, reps: number | null, bare: number | null): Fitted {
  const count = reps ?? asReps(bare);
  if (grams !== null || count === null) return UNCLEAR;
  return { kind: 'ready', grams: null, reps: count };
}

function withWeight(grams: number | null, reps: number | null, bare: number | null): Fitted {
  if (bare !== null) return UNCLEAR;
  if (grams !== null && reps !== null) return { kind: 'ready', grams, reps };
  return { kind: 'missing', field: grams === null ? 'kg' : 'reps', grams, reps };
}

/** Whether what was heard is a whole set of this exercise, a part of one, or not one. */
export function fitSet(heard: Heard, needs: SetNeeds): Fitted {
  if (heard.kind !== 'set') return heard;
  const { grams, reps, bare } = heard;
  return needs.kg ? withWeight(grams, reps, bare) : withoutWeight(grams, reps, bare);
}
