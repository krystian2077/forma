/**
 * Repetitions left in reserve after a set (RIR), 0 to 4, where 4 means "four or more". Kept as RPE
 * in tenths, the column the server has had from the start: RPE 10 is no reserve at all.
 */
export const RESERVES = [0, 1, 2, 3, 4] as const;
export type Reserve = (typeof RESERVES)[number];

const TOP = 10;
const TENTHS = 10;

export const rpeOf = (reserve: Reserve): number => (TOP - reserve) * TENTHS;

/** Null for nothing, and for what is not a reserve of this scale. */
export function reserveOf(rpe: number | null | undefined): Reserve | null {
  if (rpe == null) return null;
  const reserve = Math.round(TOP - rpe / TENTHS);
  return RESERVES.find((one) => one === Math.min(reserve, 4)) ?? null;
}
