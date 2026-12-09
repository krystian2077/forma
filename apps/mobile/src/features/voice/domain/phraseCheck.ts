import { fitSet, type Fitted } from './fitSet';
import { parseSetUtterance, type Heard } from './parseSetUtterance';

const GRAMS_PER_KG = 1000;

/** What a test sentence should turn into (content/voice-test). */
export type Expected =
  | {
      readonly kind: 'ready';
      readonly kg: number | null;
      readonly reps: number;
      readonly side?: 'left' | 'right';
      readonly warmup?: boolean;
    }
  | { readonly kind: 'missing'; readonly field: 'kg' | 'reps' }
  | { readonly kind: 'repeat' | 'skip' | 'unclear' };

export interface Phrase {
  readonly text: string;
  readonly takes: 'weight' | 'reps';
  readonly expected: Expected;
}

function readyOf(heard: Heard, { grams, reps }: Extract<Fitted, { kind: 'ready' }>): Expected {
  const kg = grams === null ? null : grams / GRAMS_PER_KG;
  if (heard.kind !== 'set') return { kind: 'ready', kg, reps };
  const side = heard.side ? { side: heard.side } : {};
  const warmup = heard.isWarmup ? { warmup: true } : {};
  return { kind: 'ready', kg, reps, ...side, ...warmup };
}

/** What was understood, in the words of the test file. */
export function understood(text: string, takes: Phrase['takes']): Expected {
  const heard = parseSetUtterance(text);
  const fitted: Fitted = fitSet(heard, { kg: takes === 'weight', reps: true });
  switch (fitted.kind) {
    case 'ready':
      return readyOf(heard, fitted);
    case 'missing':
      return { kind: 'missing', field: fitted.field };
    case 'repeat':
    case 'skip':
    case 'unclear':
      return { kind: fitted.kind };
  }
}

const keyOf = (expected: Expected): string =>
  JSON.stringify(Object.entries(expected).sort(([a], [b]) => a.localeCompare(b)));

/** True when the text, as heard, means what the sentence should. */
export const isUnderstood = (text: string, phrase: Phrase): boolean =>
  keyOf(understood(text, phrase.takes)) === keyOf(phrase.expected);
