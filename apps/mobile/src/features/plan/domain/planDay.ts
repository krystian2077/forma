import type { IsoWeekday } from '@/core/domain/LocalDate';

export type SetType = 'weight_reps' | 'reps_only' | 'bodyweight' | 'time' | 'cardio';

/** An exercise of a day. What cannot be edited yet is carried along and never lost. */
export interface PlanItem {
  readonly id: string;
  readonly exerciseId: string;
  readonly setType: SetType;
  readonly sets: number;
  readonly reps: readonly [number, number] | null;
  readonly durationS: number | null;
  readonly distanceM: number | null;
  /** Null: the default one. */
  readonly restS: number | null;
  /** Null: as the exercise is done by itself. */
  readonly isUnilateral: boolean | null;
  readonly superset: string | null;
  readonly warmups: number;
  readonly note: string | null;
}

export interface PlanDay {
  readonly id: string;
  readonly name: string;
  readonly weekdays: readonly IsoWeekday[];
  readonly items: readonly PlanItem[];
}

export const DEFAULT_REST_S = 120;

const MOST_SETS = 20;
const MOST_REPS = 100;
const REST_STEP_S = 30;
const LONGEST_REST_S = 900;
const SET_S = 40;
const WARMUP_MINUTES = 5;
const ROUND_TO = 5;

const within = (value: number, from: number, to: number) => Math.min(to, Math.max(from, value));

export const changeSets = (sets: number, by: number): number => within(sets + by, 1, MOST_SETS);

/** The whole range moves, as wide as it was. */
export function changeReps(
  [from, to]: readonly [number, number],
  by: number,
): readonly [number, number] {
  const width = to - from;
  const start = within(from + by, 1, MOST_REPS - width);
  return [start, start + width];
}

/** The end of the range moves; the range may become a single number. */
export function changeWidth(
  [from, to]: readonly [number, number],
  by: number,
): readonly [number, number] {
  return [from, within(to + by, from, MOST_REPS)];
}

export const changeRest = (rest: number | null, by: number): number =>
  within((rest ?? DEFAULT_REST_S) + by * REST_STEP_S, 0, LONGEST_REST_S);

const changeDay = (day: PlanDay, change: Partial<PlanDay>): PlanDay => ({ ...day, ...change });

export const rename = (day: PlanDay, name: string): PlanDay => changeDay(day, { name });

export function toggleWeekday(day: PlanDay, weekday: IsoWeekday): PlanDay {
  const weekdays = day.weekdays.includes(weekday)
    ? day.weekdays.filter((one) => one !== weekday)
    : [...day.weekdays, weekday].sort((a, b) => a - b);
  return changeDay(day, { weekdays });
}

export const changeItem = (day: PlanDay, id: string, change: Partial<PlanItem>): PlanDay =>
  changeDay(day, { items: day.items.map((one) => (one.id === id ? { ...one, ...change } : one)) });

export const removeItem = (day: PlanDay, id: string): PlanDay =>
  changeDay(day, { items: day.items.filter((one) => one.id !== id) });

export function moveItem(day: PlanDay, from: number, to: number): PlanDay {
  const moved = day.items[from];
  if (!moved || !day.items[to]) return day;
  const rest = day.items.filter((one) => one !== moved);
  return changeDay(day, { items: [...rest.slice(0, to), moved, ...rest.slice(to)] });
}

export const addItem = (day: PlanDay, item: PlanItem): PlanDay =>
  changeDay(day, { items: [...day.items, item] });

/** A day is known by its name; without one there is nothing to call the workout. */
export const isComplete = ({ name }: PlanDay): boolean => name.trim() !== '';

const DEFAULT_SETS = 3;
const DEFAULT_REPS: readonly [number, number] = [8, 12];
const DEFAULT_DURATION_S = 30;

export interface Chosen {
  readonly id: string;
  readonly exerciseId: string;
  readonly setType: SetType;
}

export function newItem({ id, exerciseId, setType }: Chosen): PlanItem {
  const isTimed = setType === 'time' || setType === 'cardio';
  return {
    id,
    exerciseId,
    setType,
    sets: setType === 'cardio' ? 1 : DEFAULT_SETS,
    reps: isTimed ? null : DEFAULT_REPS,
    durationS: isTimed ? DEFAULT_DURATION_S : null,
    distanceM: null,
    restS: null,
    isUnilateral: null,
    superset: null,
    warmups: 0,
    note: null,
  };
}

/** Another exercise in the same place: as many sets, but its own way of doing them. */
export function replaced(item: PlanItem, exerciseId: string, setType: SetType): PlanItem {
  if (exerciseId === item.exerciseId) return item;
  const fresh = newItem({ id: item.id, exerciseId, setType });
  const { reps, durationS } = setType === item.setType ? item : fresh;
  const { sets, restS, superset, warmups } = item;
  return { ...fresh, reps, durationS, sets, restS, superset, warmups };
}

/** docs/09 §7: sets, rests and a warm-up, in minutes. */
export function exactMinutesOf(items: readonly Pick<PlanItem, 'sets' | 'restS'>[]): number {
  const seconds = items.reduce(
    (sum, { sets, restS }) => sum + sets * (SET_S + (restS ?? DEFAULT_REST_S)),
    0,
  );
  return seconds / 60 + WARMUP_MINUTES;
}

/** Rounded to five minutes. */
export const minutesOf = (items: readonly Pick<PlanItem, 'sets' | 'restS'>[]): number =>
  Math.round(exactMinutesOf(items) / ROUND_TO) * ROUND_TO;
