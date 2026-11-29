import { blocksOf, move, parseLayout, storeLayout, toggle } from './summaryLayout';

const names = (text: string) =>
  parseLayout(text)
    .map(({ id, isOn }) => (isOn ? id : `-${id}`))
    .join();

const ALL = 'time,volume,sets,records,week,badges,ready';

describe('the layout of the summary', () => {
  it.each([
    ['nothing stored', '', ALL],
    [
      'an order',
      'week,time,volume,sets,records,badges,ready',
      'week,time,volume,sets,records,badges,ready',
    ],
    [
      'a section that is off',
      '-time,volume,sets,records,week,badges,ready',
      '-time,volume,sets,records,week,badges,ready',
    ],
    ['a section this version does not know', 'heart,time', ALL],
    ['a section twice', 'time,time,-time', ALL],
    [
      'sections that came later, on, after the known ones',
      'week,-time',
      'week,-time,volume,sets,records,badges,ready',
    ],
    ['rubbish', ',,-, -,;', ALL],
  ])('reads %s', (...[, stored, expected]) => expect(names(stored)).toBe(expected));

  it('is stored the way it is read', () => {
    const text = 'week,-time,volume,sets,-records,badges,ready';
    expect(storeLayout(parseLayout(text))).toBe(text);
  });

  it('turns one section off and on', () => {
    const off = toggle(parseLayout(''), 'week');
    expect(storeLayout(off)).toBe('time,volume,sets,records,-week,badges,ready');
    expect(storeLayout(toggle(off, 'week'))).toBe(ALL);
  });

  it.each([
    ['down', 0, 2, 'volume,sets,time,records,week,badges,ready'],
    ['up', 4, 0, 'week,time,volume,sets,records,badges,ready'],
    ['nowhere', 3, 3, ALL],
    ['past the end', 5, 99, 'time,volume,sets,records,week,ready,badges'],
    ['before the beginning', 1, -5, 'volume,time,sets,records,week,badges,ready'],
  ])('moves a section %s', (...[, from, to, expected]) => {
    expect(storeLayout(move(parseLayout(''), from, to))).toBe(expected);
  });

  it('puts the numbers into one row, at the place of the first one', () => {
    const layout = parseLayout('records,sets,week,-volume,time,badges,ready');
    expect(blocksOf(layout)).toEqual([
      { kind: 'records' },
      { kind: 'tiles', tiles: ['sets', 'time'] },
      { kind: 'week' },
      { kind: 'badges' },
      { kind: 'ready' },
    ]);
  });

  it('may be empty', () => {
    expect(blocksOf(parseLayout('').map((section) => ({ ...section, isOn: false })))).toEqual([]);
  });
});
