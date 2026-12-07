/** A weighing of the person, as the profile keeps it. */
export interface Weighing {
  readonly date: string;
  readonly grams: number;
}

/** The latest weighing on or before the day; undefined without one. */
export function bodyOn(weighings: readonly Weighing[], date: string): number | undefined {
  let found: number | undefined;
  for (const one of weighings) {
    if (one.date > date) break;
    found = one.grams;
  }
  return found;
}

/** A new weighing changes what added weight was worth, so records are computed again. */
export function weighingsPrint(weighings: readonly Weighing[]): string {
  const sum = weighings.reduce((total, { grams }) => total + grams, 0);
  return `${weighings.length}:${sum}:${weighings.at(-1)?.date ?? ''}`;
}
