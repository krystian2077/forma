import type { PlanDay, PlanItem } from './planDay';

const FIRST_LETTER = 'A'.charCodeAt(0);
const LETTERS = 26;

type Items = readonly PlanItem[];

/** Neighbours with the same mark are one superset; with three or more of them it is a circuit. */
function runsOf(items: Items): readonly Items[] {
  const runs: PlanItem[][] = [];
  for (const item of items) {
    const run = runs.at(-1);
    const isSame = item.superset !== null && run?.at(-1)?.superset === item.superset;
    if (run && isSame) run.push(item);
    else runs.push([item]);
  }
  return runs;
}

/** Letters in the order of the day. What was left alone is no superset any more. */
export function tidy(day: PlanDay): PlanDay {
  let count = 0;
  const items = runsOf(day.items).flatMap((run): Items => {
    if (run.length < 2) return run.map((item) => withMark(item, null));
    const letter = String.fromCharCode(FIRST_LETTER + (count % LETTERS));
    count += 1;
    return run.map((item) => withMark(item, letter));
  });
  return items.every((item, index) => item === day.items[index]) ? day : { ...day, items };
}

const withMark = (item: PlanItem, superset: string | null): PlanItem =>
  item.superset === superset ? item : { ...item, superset };

const indexIn = (items: Items, id: string): number => items.findIndex((one) => one.id === id);

/** Null when there is nothing after it, or they are together already. */
export function canJoin({ items }: PlanDay, id: string): boolean {
  const index = indexIn(items, id);
  const [item, next] = [items[index], items[index + 1]];
  if (!item || !next) return false;
  return item.superset === null || item.superset !== next.superset;
}

/** With the exercise after it, and with whatever either of them was joined to. */
export function join(day: PlanDay, id: string): PlanDay {
  if (!canJoin(day, id)) return day;
  const run = runsOf(day.items).map((one) => [...one]);
  const at = run.findIndex((one) => one.some((item) => item.id === id));
  const ids = new Set([...(run[at] ?? []), ...(run[at + 1] ?? [])].map((item) => item.id));
  const items = day.items.map((item) => (ids.has(item.id) ? withMark(item, id) : item));
  return tidy({ ...day, items });
}

/** The whole superset comes apart. */
export function split(day: PlanDay, id: string): PlanDay {
  const run = runsOf(day.items).find((one) => one.some((item) => item.id === id)) ?? [];
  const items = day.items.map((item) => (run.includes(item) ? withMark(item, null) : item));
  return tidy({ ...day, items });
}

/** "A1", or null for an exercise on its own. */
export function labelIn({ items }: PlanDay, id: string): string | null {
  const run = runsOf(items).find((one) => one.some((item) => item.id === id)) ?? [];
  const mark = run[0]?.superset;
  return mark && run.length > 1 ? `${mark}${indexIn(run, id) + 1}` : null;
}
