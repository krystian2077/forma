const SIX_HOURS = 6 * 3_600_000;

/** Nobody trains for so long without a set: it was forgotten (docs/05). Milliseconds. */
export const isAbandoned = (lastActivity: number, now: Date): boolean =>
  now.getTime() - lastActivity > SIX_HOURS;
