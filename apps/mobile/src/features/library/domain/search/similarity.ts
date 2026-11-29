const FAR = 1_000;

const get = (row: readonly number[], index: number): number => row[index] ?? FAR;

const areSwapped = (a: string, b: string, [i, j]: readonly [number, number]): boolean =>
  i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];

/**
 * Whether at most `limit` letters have to change; a swap of neighbors is one change, as in typing.
 * Only the cells near the diagonal are computed, and it gives up at the first hopeless row.
 */
export function isWithin(a: string, b: string, limit: number): boolean {
  if (Math.abs(a.length - b.length) > limit) return false;
  let beforeLast: number[] = [];
  let last: number[] = Array.from({ length: Math.min(b.length, limit) + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const row: number[] = i <= limit ? [i] : [];
    let best = get(row, 0);
    for (let j = Math.max(1, i - limit); j <= Math.min(b.length, i + limit); j += 1) {
      const same = get(last, j - 1) + (a[i - 1] === b[j - 1] ? 0 : 1);
      const swap = areSwapped(a, b, [i, j]) ? get(beforeLast, j - 2) + 1 : FAR;
      const cost = Math.min(same, swap, get(last, j) + 1, get(row, j - 1) + 1);
      row[j] = cost;
      best = Math.min(best, cost);
    }
    if (best > limit) return false;
    beforeLast = last;
    last = row;
  }
  return get(last, b.length) <= limit;
}

export function trigrams(text: string): ReadonlySet<string> {
  const padded = ` ${text} `;
  const found = new Set<string>();
  for (let i = 0; i + 3 <= padded.length; i += 1) found.add(padded.slice(i, i + 3));
  return found;
}

/** From 0 (nothing in common) to 1 (the same). */
export function overlap(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const trigram of a) if (b.has(trigram)) shared += 1;
  return (2 * shared) / (a.size + b.size);
}
