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

/** A day of a new measurement moves the average by a tenth (docs/22 §3: simpler and better than Kalman). */
const DAILY = 0.1;
const MS_PER_DAY = 86_400_000;

/**
 * The weighted average of the measurements, the oldest first: water and salt of one day move it
 * little. Two days apart count as two days of the same weight. Null without measurements.
 */
/** The average after every measurement, as many as there are measurements. */
export function trendSeries(measurements: readonly Measurement[]): readonly number[] {
  const series: number[] = [];
  let trend: number | null = null;
  let last = 0;
  for (const { date, grams } of measurements) {
    const day = Date.parse(date) / MS_PER_DAY;
    const days: number = trend === null ? 0 : Math.max(1, Math.round(day - last));
    const weight: number = 1 - (1 - DAILY) ** days;
    trend = trend === null ? grams : trend + weight * (grams - trend);
    last = day;
    series.push(trend);
  }
  return series;
}

export function trendOf(measurements: readonly Measurement[]): number | null {
  const trend = trendSeries(measurements).at(-1);
  return trend === undefined ? null : Math.round(trend / STEP_G) * STEP_G;
}

const SHORTEST_MM = 1_000;
const TALLEST_MM = 2_500;
const START_MM = 1_700;

export const changeHeight = (millimeters: number | null, centimeters: number): number =>
  Math.min(TALLEST_MM, Math.max(SHORTEST_MM, (millimeters ?? START_MM) + centimeters * 10));
