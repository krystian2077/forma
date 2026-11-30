import {
  add,
  configure,
  DEFAULT_LAYOUTS,
  MOST_CARDS,
  move,
  remove,
  resize,
  withoutTwins,
  type PlacedCard,
} from './layout';

const cards = (...types: string[]): readonly PlacedCard[] =>
  types.map((type) => ({ type, size: 'large', config: {} }));
const told = (list: readonly PlacedCard[]) => list.map(({ type }) => type).join(' ');

it.each([
  ['a', 'c', 'b c a'],
  ['c', 'a', 'c a b'],
  ['b', 'c', 'a c b'],
  ['a', 'a', 'a b c'],
  ['a', 'nothing', 'a b c'],
  ['nothing', 'a', 'a b c'],
])('%s moved onto %s makes %s', (from, to, expected) => {
  expect(told(move(cards('a', 'b', 'c'), from, to))).toBe(expected);
});

it('a hidden card between keeps its place', () => {
  expect(told(move(cards('a', 'hidden', 'b'), 'b', 'a'))).toBe('b a hidden');
});

it('adds at the end, and never the same card twice', () => {
  const list = add(cards('a'), 'b', 'small');
  expect(list.at(-1)).toEqual({ type: 'b', size: 'small', config: {} });
  expect(add(list, 'b', 'large')).toBe(list);
});

it('changes one card and leaves the others', () => {
  const list = cards('a', 'b');
  expect(told(remove(list, 'a'))).toBe('b');
  expect(resize(list, 'b', 'small').map(({ size }) => size)).toEqual(['large', 'small']);
  expect(configure(list, 'a', { ids: ['x'] }).map(({ config }) => config)).toEqual([
    { ids: ['x'] },
    {},
  ]);
});

it('of twins the first one stays', () => {
  expect(told(withoutTwins(cards('a', 'b', 'a')))).toBe('a b');
});

it.each(Object.entries(DEFAULT_LAYOUTS))('the default of %s fits the limit', (_screen, list) => {
  expect(list.length).toBeLessThanOrEqual(MOST_CARDS);
  expect(withoutTwins(list)).toEqual(list);
});
