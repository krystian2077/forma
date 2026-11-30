export interface Measurement {
  readonly date: string;
  readonly grams: number;
}

export const STEP_G = 100;
const LIGHTEST_G = 20_000;
const HEAVIEST_G = 400_000;
const START_G = 70_000;

export const changeWeight = (grams: number, steps: number): number =>
  Math.min(HEAVIEST_G, Math.max(LIGHTEST_G, grams + steps * STEP_G));

/** What the sheet begins with: the last measurement, or somewhere in the middle. */
export const startingWeight = (measurements: readonly Measurement[]): number =>
  measurements.at(-1)?.grams ?? START_G;

const SHORTEST_MM = 1_000;
const TALLEST_MM = 2_500;
const START_MM = 1_700;

export const changeHeight = (millimeters: number | null, centimeters: number): number =>
  Math.min(TALLEST_MM, Math.max(SHORTEST_MM, (millimeters ?? START_MM) + centimeters * 10));
