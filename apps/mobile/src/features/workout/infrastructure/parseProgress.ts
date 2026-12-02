import type { Progress } from '../application/workout';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isCount = (value: unknown): boolean => Number.isInteger(value) && Number(value) >= 0;

const isDraft = (value: unknown): boolean =>
  value === null ||
  (isObject(value) && isObject(value['cells']) && typeof value['active'] === 'string');

const isOneOf = (value: unknown, options: readonly unknown[]): boolean => options.includes(value);

const isExercise = (value: unknown): boolean =>
  isObject(value) &&
  // Below zero: a day made shorter has fewer sets than its plan.
  Number.isInteger(value['extra']) &&
  isCount(value['openWarmups']) &&
  isDraft(value['draft']) &&
  isDraft(value['editDraft']) &&
  isOneOf(value['load'], [undefined, null, 'none', 'added', 'band']) &&
  (value['timing'] == null || isCount(value['timing']));

/** Written by an older version of the app, perhaps. Losing half a set beats not starting. */
export function parseProgress(data: unknown): Progress | null {
  if (!isObject(data) || !isCount(data['current']) || !isObject(data['exercises'])) return null;
  return Object.values(data['exercises']).every(isExercise) ? (data as unknown as Progress) : null;
}
