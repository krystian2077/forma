import { highlight, matches } from './searchSettings';

const rest = { title: 'Domyślna przerwa', synonyms: 'odpoczynek, pauza' };

it.each([
  ['przerwa', true],
  ['PRZ', true],
  ['domyslna prze', true],
  ['pauza', true],
  ['odpocz', true],
  ['rwa', false],
  ['przerwa kolor', false],
  ['', false],
  ['   ', false],
])('%j finds the rest: %s', (query, expected) => {
  expect(matches(rest, query)).toBe(expected);
});

it('reads Polish letters written without tails', () => {
  expect(matches({ title: 'Wygląd', synonyms: 'ciężar, łatwy' }, 'wyglad')).toBe(true);
  expect(matches({ title: 'Wygląd', synonyms: 'ciężar, łatwy' }, 'latwy')).toBe(true);
});

it.each([
  ['Domyślna przerwa', 'prze', ['Domyślna ', 'prze', 'rwa']],
  ['Domyślna przerwa', 'domyslna', ['', 'Domyślna', ' przerwa']],
  ['Domyślna przerwa', 'pauza', null],
  ['Domyślna przerwa', '', null],
])('in %j marks %j', (title, query, expected) => {
  expect(highlight(title, query)).toEqual(expected);
});
