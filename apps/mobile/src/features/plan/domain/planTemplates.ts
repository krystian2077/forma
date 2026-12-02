import type { Muscle } from '@/core/domain/Muscle';

import type { DayCount, DayKind, GeneratedDay } from './planRequest';

export type Slot = readonly Muscle[];

/** Patterns of movement, the most important first. A shorter workout takes the first ones. */
export const SLOTS: Readonly<Record<DayKind, readonly Slot[]>> = {
  full: [
    ['quads'],
    ['chest'],
    ['lats', 'upper_back'],
    ['hamstrings', 'glutes'],
    ['shoulders_side', 'shoulders_front'],
    ['glutes', 'abductors'],
  ],
  upper: [
    ['lats'],
    ['chest'],
    ['upper_back'],
    ['shoulders_front', 'shoulders_side'],
    ['biceps'],
    ['triceps'],
  ],
  // Calves fourth: from the sixth place they never fitted into 45 or 60 minutes (docs/22 §4).
  lower: [['quads'], ['hamstrings'], ['glutes'], ['calves'], ['quads'], ['abductors']],
  push: [['chest'], ['shoulders_front'], ['chest'], ['shoulders_side'], ['triceps'], ['triceps']],
  pull: [['lats'], ['upper_back'], ['shoulders_rear'], ['lats'], ['biceps'], ['biceps']],
  legs: [['quads'], ['hamstrings'], ['glutes'], ['calves'], ['abductors'], ['quads']],
  glutes: [['glutes'], ['hamstrings'], ['glutes'], ['abductors'], ['quads'], ['adductors']],
};

export const SPLITS: Readonly<Record<DayCount, readonly DayKind[]>> = {
  2: ['full', 'full'],
  3: ['full', 'full', 'full'],
  4: ['upper', 'lower', 'upper', 'lower'],
  5: ['upper', 'lower', 'push', 'pull', 'legs'],
  6: ['push', 'pull', 'legs', 'push', 'pull', 'legs'],
};
// Lower body never on two days in a row: legs on Wednesday, glutes again on Friday (audit 2.12).
export const FIVE_FOR_GLUTES: readonly DayKind[] = ['glutes', 'upper', 'legs', 'upper', 'glutes'];

export const WEEKDAYS: Readonly<Record<DayCount, readonly GeneratedDay['weekday'][]>> = {
  2: [1, 4],
  3: [1, 3, 5],
  4: [1, 2, 4, 5],
  5: [1, 2, 3, 4, 5],
  6: [1, 2, 3, 4, 5, 6],
};
