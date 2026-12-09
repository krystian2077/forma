import { LocalDate } from '@/core/domain/LocalDate';

/** One weighing as Apple Health keeps it. */
export interface HealthWeight {
  readonly at: Date;
  readonly kg: number;
}

export interface DailyWeight {
  readonly date: string;
  readonly grams: number;
}

const LIGHTEST_G = 20_000;
const HEAVIEST_G = 400_000;
const G_PER_KG = 1000;

/**
 * A day has one weight, like a day typed by hand: the last weighing wins, as the scale shows it
 * at night after the morning. Outside the range of the weight sheet it is a wrong entry.
 */
export function dailyWeights(samples: readonly HealthWeight[]): readonly DailyWeight[] {
  const days = new Map<string, { readonly time: number; readonly grams: number }>();
  for (const { at, kg } of samples) {
    const grams = Math.round(kg * G_PER_KG);
    if (!(grams >= LIGHTEST_G && grams <= HEAVIEST_G)) continue;
    const date = LocalDate.fromInstant(at).toString();
    const known = days.get(date);
    if (!known || known.time <= at.getTime()) days.set(date, { time: at.getTime(), grams });
  }
  return [...days]
    .map(([date, { grams }]) => ({ date, grams }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
