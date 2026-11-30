import type { HistoryRepository } from './ports';

const SEPARATOR = ';';
/** Without it Excel reads Polish letters wrongly. */
const BOM = '\ufeff';
const GRAMS = 1000;

/** A sheet would run a text that begins like a formula. */
const harmless = (text: string): string => (/^[=+\-@\t\r]/.test(text) ? `'${text}` : text);

function cell(value: string | number): string {
  if (typeof value === 'number') return String(value).replace('.', ',');
  const text = harmless(value);
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export interface CsvLabels {
  readonly columns: readonly string[];
  readonly sides: Readonly<Record<'both' | 'left' | 'right', string>>;
  readonly warmup: string;
}

/** Every set that was done, the oldest first, one in a row. */
export function exportCsv(
  repository: Pick<HistoryRepository, 'workouts' | 'exercisesOf'>,
  { columns, sides, warmup }: CsvLabels,
): string {
  const rows = [...repository.workouts()].reverse().flatMap(({ id, name, date }) =>
    repository.exercisesOf(id).flatMap((exercise) => {
      const places = [...new Set(exercise.sets.map(({ place }) => place))];
      return exercise.sets.map(({ place, side, isWarmup, grams, reps, load, seconds, meters }) => [
        date.toString(),
        name,
        exercise.name,
        places.indexOf(place) + 1,
        sides[side],
        isWarmup ? warmup : '',
        grams === null ? '' : ((load === 'band' ? -1 : 1) * grams) / GRAMS,
        seconds != null && reps === 0 ? '' : reps,
        seconds ?? '',
        meters ?? '',
      ]);
    }),
  );
  const lines = [[...columns], ...rows].map((row) => row.map(cell).join(SEPARATOR));
  return `${BOM}${lines.join('\r\n')}\r\n`;
}
