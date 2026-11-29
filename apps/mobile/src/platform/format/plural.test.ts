import { pluralForm } from './plural';

it.each([
  [0, 'many'],
  [1, 'one'],
  [2, 'few'],
  [4, 'few'],
  [5, 'many'],
  [11, 'many'],
  [12, 'many'],
  [14, 'many'],
  [15, 'many'],
  [21, 'many'],
  [22, 'few'],
  [101, 'many'],
  [112, 'many'],
  [122, 'few'],
])('%s in Polish is %s', (count, form) => expect(pluralForm(count, 'pl')).toBe(form));

it.each([
  [1, 'one'],
  [2, 'many'],
  [22, 'many'],
])('%s in English is %s', (count, form) => expect(pluralForm(count, 'en')).toBe(form));
