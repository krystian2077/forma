import { DAY_COUNTS, LIMITS, MINUTES, type Limit, type PlanRequest } from '../domain/planRequest';
import type { Part } from '../domain/planRules';

/** What a person may have or not have, as it is called in a gym. */
export const EQUIPMENT = {
  barbell: ['barbell', 'ez_bar'],
  smith: ['smith'],
  dumbbell: ['dumbbell'],
  cable: ['cable'],
  machine: ['machine'],
  band: ['band'],
  kettlebell: ['kettlebell'],
} as const;
export type EquipmentGroup = keyof typeof EQUIPMENT;
export const GROUPS = Object.keys(EQUIPMENT) as EquipmentGroup[];

export const GOALS = ['strength', 'physique', 'fitness'] as const;
export const WANTED_PARTS: readonly Part[] = ['glutes', 'back', 'legs', 'shoulders', 'chest'];
/** More of them would be everything, and so nothing. */
export const MOST_WANTED = 2;

/** The answers, in the order of the screen. */
export interface Answers {
  readonly days: PlanRequest['days'];
  readonly minutes: PlanRequest['minutes'];
  readonly goal: PlanRequest['goal'];
  readonly wanted: readonly Part[];
  readonly groups: readonly EquipmentGroup[];
  readonly limits: readonly Limit[];
}

export const FIRST_ANSWERS: Answers = {
  days: 3,
  minutes: 60,
  goal: 'physique',
  wanted: [],
  groups: GROUPS,
  limits: [],
};

export const toRequest = ({
  days,
  minutes,
  goal,
  wanted,
  groups,
  limits,
}: Answers): PlanRequest => ({
  days,
  minutes,
  goal,
  priority: wanted,
  equipment: groups.flatMap((group) => EQUIPMENT[group]),
  limits,
});

const listOf = <Value extends string>(text: unknown, known: readonly Value[]): readonly Value[] => {
  const parts = String(text ?? '').split(',');
  return known.filter((one) => parts.includes(one));
};

/** Answers travel in the address, so that the screen of the result can be opened again. */
export const toParams = ({ days, minutes, goal, wanted, groups, limits }: Answers) => ({
  days: String(days),
  minutes: String(minutes),
  goal,
  wanted: wanted.join(),
  groups: groups.join(),
  limits: limits.join(),
});

export const fromParams = (params: Readonly<Record<string, unknown>>): Answers => ({
  days: DAY_COUNTS.find((one) => String(one) === params['days']) ?? FIRST_ANSWERS.days,
  minutes: MINUTES.find((one) => String(one) === params['minutes']) ?? FIRST_ANSWERS.minutes,
  goal: GOALS.find((one) => one === params['goal']) ?? FIRST_ANSWERS.goal,
  wanted: listOf(params['wanted'], WANTED_PARTS).slice(0, MOST_WANTED),
  groups: listOf(params['groups'], GROUPS),
  limits: listOf(params['limits'], LIMITS),
});

export const toggled = <Value>(values: readonly Value[], value: Value): readonly Value[] =>
  values.includes(value) ? values.filter((one) => one !== value) : [...values, value];
