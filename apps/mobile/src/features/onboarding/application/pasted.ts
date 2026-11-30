interface Amount {
  readonly sets: number;
  readonly reps: readonly [number, number] | null;
  readonly durationS: number | null;
}

interface Line {
  readonly name: string;
  readonly amount: Amount | null;
  readonly grams: number | null;
}

interface Day<L extends Line> {
  readonly name: string;
  readonly weekdays: readonly number[];
  readonly exercises: readonly L[];
}

interface Known {
  readonly id: string;
}

export type Match<E extends Known> =
  | { readonly kind: 'sure'; readonly exercise: E }
  | { readonly kind: 'unsure'; readonly candidates: readonly E[] }
  | { readonly kind: 'unknown' };

/** Instead of an exercise of the library: make one under the name that was written. */
export const OWN = 'own';

export interface Recognized<E extends Known> {
  readonly key: string;
  readonly line: Line;
  readonly match: Match<E>;
  /** An id, or OWN. */
  readonly chosen: string;
}

export interface RecognizedDay<E extends Known> {
  readonly name: string;
  readonly weekdays: readonly number[];
  readonly lines: readonly Recognized<E>[];
}

const defaultOf = <E extends Known>(match: Match<E>): string => {
  if (match.kind === 'sure') return match.exercise.id;
  return match.kind === 'unsure' ? (match.candidates[0]?.id ?? OWN) : OWN;
};

/**
 * Joins the lines with the library. A line without numbers may be anything, so it counts only when
 * it is surely an exercise.
 */
export function recognize<E extends Known>(
  days: readonly Day<Line>[],
  match: (name: string) => Match<E>,
  choices: ReadonlyMap<string, string>,
): readonly RecognizedDay<E>[] {
  return days
    .map(({ name, weekdays, exercises }, day) => ({
      name,
      weekdays,
      lines: exercises.flatMap((line, index) => {
        const found = match(line.name);
        if (!line.amount && found.kind !== 'sure') return [];
        const key = `${day} ${index} ${line.name}`;
        return [{ key, line, match: found, chosen: choices.get(key) ?? defaultOf(found) }];
      }),
    }))
    .filter(({ lines }) => lines.length > 0);
}
