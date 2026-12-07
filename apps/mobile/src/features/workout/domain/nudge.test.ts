import { nudge, canNudge } from './nudge';
import type { SetDraft } from './setDraft';

const draft = (
  kg: string,
  reps: string,
  active: 'both.kg' | 'both.reps' = 'both.kg',
): SetDraft => ({
  cells: { 'both.kg': kg, 'both.reps': reps },
  active,
  isFresh: false,
});

it.each([
  ['barbell', '45', 1, '47,5'],
  ['barbell', '47,5', -1, '45'],
  ['barbell', '1', -1, '0'],
  ['machine', '12,25', 1, '14,75'],
  ['dumbbell', '8', 1, '9'],
  ['dumbbell', '10', 1, '12'],
  ['dumbbell', '10', -1, '9'],
  ['dumbbell', '12', -1, '10'],
  ['kettlebell', '16', 1, '20'],
  ['kettlebell', '16', -1, '12'],
])('%s: %s kg and %i step is %s kg', (...[equipment, kg, by, expected]) => {
  expect(nudge(draft(kg, ''), by as 1 | -1, equipment).cells['both.kg']).toBe(expected);
});

it('changes repetitions by one, never below none', () => {
  expect(nudge(draft('45', '12', 'both.reps'), 1, 'dumbbell').cells['both.reps']).toBe('13');
  expect(nudge(draft('45', '0', 'both.reps'), -1, 'dumbbell').cells['both.reps']).toBe('0');
});

it('leaves an empty field empty: the fields begin empty on purpose', () => {
  const empty = draft('', '');
  expect(nudge(empty, 1, 'barbell')).toBe(empty);
  expect(canNudge(empty)).toBe(false);
  expect(canNudge(draft('45', ''))).toBe(true);
  expect(canNudge(null)).toBe(false);
});

it('the next digit replaces what ± made, like any value given by the app', () => {
  expect(nudge(draft('45', ''), 1, 'barbell').isFresh).toBe(true);
});
