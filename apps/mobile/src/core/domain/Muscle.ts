/** The closed list of docs/07, the same as on the server. */
export const MUSCLES = [
  'chest',
  'shoulders_front',
  'shoulders_side',
  'shoulders_rear',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'obliques',
  'lats',
  'traps',
  'upper_back',
  'lower_back',
  'glutes',
  'quads',
  'hamstrings',
  'adductors',
  'abductors',
  'calves',
] as const;

export type Muscle = (typeof MUSCLES)[number];
