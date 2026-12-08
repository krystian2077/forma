import { proposalsFrom, type Facts, type Planned, type Session } from '../rules';

/** What the rules are told, as small as a test needs it. */
export const session = (daysAgo: number, kg: number, totalReps = 30): Session => ({
  daysAgo,
  date: `day-${daysAgo}`,
  max: kg * 1300,
  grams: kg * 1000,
  totalReps,
});
export const item = (changes: Partial<Planned> = {}): Planned => ({
  itemId: 'item',
  exerciseId: 'row',
  name: 'Wiosłowanie',
  dayName: 'Góra',
  sets: 3,
  part: 'back',
  equipment: 'barbell',
  sessions: [],
  ready: null,
  body: 0,
  leastReps: null,
  fromReps: 8,
  below: null,
  ...changes,
});
export const facts = (changes: Partial<Facts> = {}): Facts => ({
  isReturning: false,
  items: [],
  planId: 'plan',
  planDays: 10,
  load: [],
  swaps: [],
  sinceLighterWeek: null,
  ...changes,
});
export const told = (changes: Partial<Facts>) =>
  proposalsFrom(facts(changes)).map(({ key }) => key);
