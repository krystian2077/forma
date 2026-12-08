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

/** How far back the screen Ciało looks for the change of weight (C5: "w 8 tygodni"). */
export const CHANGE_DAYS = 56;

export interface WeightChange {
  readonly grams: number;
  /** Between the two measurements compared. */
  readonly days: number;
}

const dayNumber = (date: string): number => Date.parse(`${date}T00:00:00Z`) / MS_PER_DAY;

/**
 * The last measurement against the first one of the last eight weeks before it; null without two
 * measurements in that time.
 */
export function recentChange(measurements: readonly Measurement[]): WeightChange | null {
  const last = measurements.at(-1);
  if (!last) return null;
  const from = dayNumber(last.date) - CHANGE_DAYS;
  const first = measurements.find(({ date }) => dayNumber(date) >= from);
  if (!first || first === last) return null;
  return { grams: last.grams - first.grams, days: dayNumber(last.date) - dayNumber(first.date) };
}
