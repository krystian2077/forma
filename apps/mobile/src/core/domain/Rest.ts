/** The setting of a person who left the length of the rest to the exercise. */
export const REST_BY_EXERCISE = -1;

const COMPOUND_S = 180;
const USUAL_S = 120;

interface RestOf {
  /** Seconds the plan gives this exercise. */
  readonly planned: number | null;
  readonly setting: number;
  readonly isCompound: boolean;
}

/** The plan first, then the person, then the kind of exercise. Seconds. */
export function restOf({ planned, setting, isCompound }: RestOf): number {
  if (planned !== null) return planned;
  if (setting !== REST_BY_EXERCISE) return setting;
  return isCompound ? COMPOUND_S : USUAL_S;
}

/** By half a minute. Below no rest at all lies the one that depends on the exercise. */
export function changeRestSetting(setting: number, by: 1 | -1, longest: number): number {
  const STEP = 30;
  if (setting === REST_BY_EXERCISE) return by > 0 ? 0 : REST_BY_EXERCISE;
  const next = setting + by * STEP;
  return next < 0 ? REST_BY_EXERCISE : Math.min(longest, next);
}
