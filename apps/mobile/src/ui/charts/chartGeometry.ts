export interface Point {
  readonly x: number;
  readonly y: number;
}

interface Box {
  readonly width: number;
  readonly height: number;
  readonly padding: number;
}

/** Spreads values over the box, the highest on top. A flat series runs through the middle. */
export function linePoints(values: readonly number[], box: Box): readonly Point[] {
  const { width, height, padding } = box;
  const min = Math.min(...values);
  const range = Math.max(...values) - min;
  const step = values.length > 1 ? (width - 2 * padding) / (values.length - 1) : 0;
  const innerHeight = height - 2 * padding;
  return values.map((value, index) => ({
    x: padding + index * step,
    y: padding + innerHeight * (range === 0 ? 0.5 : 1 - (value - min) / range),
  }));
}

/** Heights as a share of the tallest bar, from 0 to 1. */
export function barShares(values: readonly number[]): readonly number[] {
  const max = Math.max(0, ...values);
  return values.map((value) => (max === 0 ? 0 : Math.max(0, value) / max));
}
