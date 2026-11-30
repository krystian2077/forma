import type { IsoWeekday } from '@/core/domain/LocalDate';

export type WeekdayRange = readonly [IsoWeekday, IsoWeekday];

const SHORTEST_RANGE = 3;

/** Three or more days in a row are said as a range: Monday to Friday. */
export function weekdayRanges(weekdays: readonly IsoWeekday[]): readonly WeekdayRange[] {
  const sorted = [...new Set(weekdays)].sort((a, b) => a - b);
  const runs: IsoWeekday[][] = [];
  for (const weekday of sorted) {
    const last = runs.at(-1);
    if (last?.at(-1) === weekday - 1) last.push(weekday);
    else runs.push([weekday]);
  }
  return runs.flatMap((run): WeekdayRange[] => {
    const [first] = run;
    const last = run.at(-1);
    return run.length >= SHORTEST_RANGE && first && last
      ? [[first, last]]
      : run.map((one) => [one, one]);
  });
}
