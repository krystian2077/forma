/** Every gym has them, the heaviest first. Grams, because 1,25 kg is not exact in floating point. */
export const PLATES_G = [25_000, 20_000, 15_000, 10_000, 5_000, 2_500, 1_250] as const;

export interface Loading {
  /** On each side of the bar, the heaviest first. */
  readonly perSide: readonly number[];
  /** What can really be put on. The same as asked when it can. */
  readonly totalG: number;
}

/** Null when the weight is not even the bar. */
export function loadingOf(
  grams: number,
  barG: number,
  plates: readonly number[] = PLATES_G,
): Loading | null {
  if (grams < barG) return null;
  let rest = Math.floor((grams - barG) / 2);
  const perSide: number[] = [];
  for (const plate of plates) {
    while (rest >= plate) {
      perSide.push(plate);
      rest -= plate;
    }
  }
  return { perSide, totalG: barG + 2 * perSide.reduce((sum, plate) => sum + plate, 0) };
}

/** "15 + 2 × 2,5": equal plates are counted. */
export function grouped(perSide: readonly number[]): readonly (readonly [number, number])[] {
  const counts = new Map<number, number>();
  perSide.forEach((plate) => counts.set(plate, (counts.get(plate) ?? 0) + 1));
  return [...counts].map(([plate, count]) => [plate, count] as const);
}
