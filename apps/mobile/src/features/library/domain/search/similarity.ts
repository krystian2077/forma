interface Rows {
  readonly beforeLast: readonly number[];
  readonly last: readonly number[];
}

const at = (row: readonly number[], index: number): number => row[index] ?? Infinity;

function nextRow(a: string, b: string, { beforeLast, last }: Rows): number[] {
  const i = at(last, 0) + 1;
  const row = [i];
  for (let j = 1; j <= b.length; j += 1) {
    const isSame = a[i - 1] === b[j - 1];
    const isSwap = a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
    const replaced = at(last, j - 1) + (isSame ? 0 : 1);
    const swapped = isSwap ? at(beforeLast, j - 2) + 1 : Infinity;
    row.push(Math.min(replaced, swapped, at(last, j) + 1, at(row, j - 1) + 1));
  }
  return row;
}

/** How many letters have to change; a swap of neighbors is one change, as in typing. */
export function distance(a: string, b: string): number {
  let rows: Rows = {
    beforeLast: [],
    last: Array.from({ length: b.length + 1 }, (_, index) => index),
  };
  for (let i = 0; i < a.length; i += 1) {
    rows = { beforeLast: rows.last, last: nextRow(a, b, rows) };
  }
  return at(rows.last, b.length);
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
