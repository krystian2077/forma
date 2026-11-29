/** The place a dragged row would take: it moves on when it covers half of its neighbor. */
export function targetOf(drag: {
  readonly from: number;
  readonly distance: number;
  readonly height: number;
  readonly count: number;
}): number {
  'worklet';
  if (drag.height <= 0) return drag.from;
  const place = drag.from + Math.round(drag.distance / drag.height);
  return Math.max(0, Math.min(drag.count - 1, place));
}

/** How many rows a row steps aside for the one being dragged. */
export function stepOf(index: number, from: number, to: number): -1 | 0 | 1 {
  'worklet';
  if (index > from && index <= to) return -1;
  return index < from && index >= to ? 1 : 0;
}
