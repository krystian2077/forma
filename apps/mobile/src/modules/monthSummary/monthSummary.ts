import type { PastWorkout } from '@/features/history';

export interface Lifted {
  readonly exerciseId: string;
  /** Of every workout, the oldest first. */
  readonly points: readonly { readonly date: string; readonly grams: number }[];
}

export interface Progress {
  readonly exerciseId: string;
  readonly change: number;
}

interface Period {
  readonly from: string;
  /** The first day that is no longer in it. */
  readonly to: string;
}

const MOST = 3;

const best = (points: Lifted['points'], isIn: (date: string) => boolean): number =>
  Math.max(0, ...points.filter(({ date }) => isIn(date)).map(({ grams }) => grams));

/** Where the weight grew most, compared with everything before the month. */
export function progressIn({ from, to }: Period, lifted: readonly Lifted[]): readonly Progress[] {
  return lifted
    .map(({ exerciseId, points }) => {
      const before = best(points, (date) => date < from);
      const now = best(points, (date) => date >= from && date < to);
      return { exerciseId, change: before > 0 ? now - before : 0 };
    })
    .filter(({ change }) => change > 0)
    .sort((a, b) => b.change - a.change)
    .slice(0, MOST);
}

/** Records and badges are counted by their date as well. */
export const countIn = ({ from, to }: Period, dates: readonly string[]): number =>
  dates.filter((date) => date >= from && date < to).length;

export const totalsOf = (workouts: readonly Pick<PastWorkout, 'grams' | 'sets'>[]) => ({
  workouts: workouts.length,
  sets: workouts.reduce((sum, { sets }) => sum + sets, 0),
  grams: workouts.reduce((sum, { grams }) => sum + grams, 0),
});
