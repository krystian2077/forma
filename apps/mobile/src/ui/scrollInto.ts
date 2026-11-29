interface Place {
  /** Of the row, from the beginning of the content. */
  readonly top: number;
  readonly height: number;
  /** How far the list is scrolled, and how much of it one can see. */
  readonly offset: number;
  readonly viewport: number;
}

/** Around a row, so that it does not stick to the edge. */
export const MARGIN = 12;

/** Where to scroll so that the whole row is visible; null when it already is. */
export function scrollInto({ top, height, offset, viewport }: Place): number | null {
  const first = Math.max(0, top - MARGIN);
  const last = top + height + MARGIN - viewport;
  // A row taller than the window shows its beginning.
  if (top < offset || last > first) return first;
  return last > offset ? last : null;
}
