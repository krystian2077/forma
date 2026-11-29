import { createId } from '@/core/domain/Id';
import { Reps } from '@/core/domain/Reps';
import type { Result } from '@/core/domain/Result';
import { Weight } from '@/core/domain/Weight';

import type { SetEntry } from './Session';
import { sessionTotals } from './sessionTotals';

function valueOf<T>(result: Result<T, string>): T {
  if (!result.ok) throw new Error(result.error);
  return result.value;
}
const kg = (kilograms: number) => valueOf(Weight.fromKilograms(kilograms));
const reps = (count: number) => valueOf(Reps.of(count));

const entry = (changes: Partial<SetEntry>): SetEntry => ({
  id: createId('set'),
  sessionExerciseId: createId('exercise'),
  position: 0,
  side: 'both',
  isWarmup: false,
  weight: null,
  addedWeight: null,
  reps: reps(10),
  completedAt: new Date(0),
  ...changes,
});

const totals = (...entries: Partial<SetEntry>[]) => {
  const { volume, sets } = sessionTotals(entries.map(entry));
  return [volume.toKilograms(), sets];
};

describe('session totals', () => {
  it('of an empty session are zero', () => {
    expect(totals()).toEqual([0, 0]);
  });

  it('multiply weight by reps without rounding', () => {
    expect(totals({ weight: kg(22.5) }, { weight: kg(20), position: 1 })).toEqual([425, 2]);
  });

  it('leave warm-up sets out', () => {
    expect(totals({ weight: kg(20), isWarmup: true }, { weight: kg(40) })).toEqual([400, 1]);
  });

  it('count both sides of one set once but with the volume of both', () => {
    const weight = kg(10);
    expect(totals({ weight, side: 'left' }, { weight, side: 'right' })).toEqual([200, 1]);
  });

  it('count the same position of two exercises as two sets', () => {
    const other = createId<'SessionExercise'>('other');
    expect(totals({}, { sessionExerciseId: other })).toEqual([0, 2]);
  });

  it('count only the added weight of a body weight set', () => {
    expect(totals({ addedWeight: kg(5) }, { position: 1 })).toEqual([50, 2]);
  });

  it('give no volume to a set without reps', () => {
    expect(totals({ weight: kg(10), reps: null })).toEqual([0, 1]);
  });
});
