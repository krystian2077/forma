import type { Muscle } from '@/core/domain/Muscle';

import { insightsOf, levelOf, loadOf, musclesOf, type Effort } from './muscleLoad';

const effort = (sets: number, main: Muscle[], helping: Muscle[] = []): Effort => ({
  sets,
  main,
  helping,
});
const told = (...efforts: Effort[]) =>
  loadOf(efforts)
    .filter(({ sets }) => sets > 0)
    .map(({ part, sets }) => `${part} ${sets}`)
    .join(', ');

describe('the load of a week', () => {
  it.each([
    ['a main muscle', [effort(4, ['chest'])], 'chest 4'],
    ['a helping one', [effort(4, ['chest'], ['triceps'])], 'chest 4, arms 2'],
    ['two muscles of one part', [effort(4, ['lats', 'upper_back'])], 'back 4'],
    ['main and helping in one part', [effort(4, ['quads'], ['hamstrings'])], 'legs 4'],
    ['the lower back alone', [effort(4, ['lower_back'])], 'back 2'],
    ['the lower back and the lats', [effort(4, ['lower_back', 'lats'])], 'back 4'],
    ['half sets are rounded', [effort(3, ['chest'], ['abs'])], 'chest 3, abs 2'],
    ['many exercises', [effort(3, ['chest']), effort(4, ['chest'])], 'chest 7'],
    ['nothing', [], ''],
  ])('%s', (_name, efforts, expected) => {
    expect(told(...efforts)).toBe(expected);
  });

  it('always has all the parts, the most first', () => {
    const load = loadOf([effort(2, ['abs']), effort(9, ['glutes'])]);
    expect(load).toHaveLength(7);
    expect(load.slice(0, 2).map(({ part }) => part)).toEqual(['glutes', 'abs']);
  });

  it.each([
    [0, 'none'],
    [1, 'little'],
    [9, 'little'],
    [10, 'enough'],
    [20, 'enough'],
    [21, 'much'],
  ])('%s sets are %s', (sets, level) => {
    expect(levelOf(sets)).toBe(level);
  });
});

it('the map tells what gets enough and what only something', () => {
  expect(musclesOf([effort(10, ['glutes'], ['hamstrings']), effort(0, ['abs'])])).toEqual({
    main: ['glutes'],
    helping: ['hamstrings'],
  });
});

describe('insights', () => {
  const kinds = (...efforts: Effort[]) =>
    insightsOf(efforts).map((one) => ('part' in one ? `${one.kind} ${one.part}` : one.kind));

  it('are none without training', () => {
    expect(kinds()).toEqual([]);
    expect(kinds(effort(0, ['chest']))).toEqual([]);
  });

  it('begin with what gets too little, the weakest of them', () => {
    expect(kinds(effort(12, ['quads']), effort(8, ['glutes']), effort(3, ['abs']))).toEqual([
      'little abs',
      'none back',
      'most legs',
    ]);
  });

  it.each([
    [10, 8, null],
    [12, 9, null],
    [12, 8, 'push'],
    [8, 12, 'pull'],
    [0, 12, 'pull'],
  ])('%s sets of pushing and %s of pulling', (push, pull, expected) => {
    const found = insightsOf([effort(push, ['chest']), effort(pull, ['lats'])]);
    const uneven = found.find((one) => 'push' in one);
    expect(uneven?.kind ?? null).toBe(expected);
    if (uneven) expect(uneven).toMatchObject({ push, pull });
  });

  it('are three at most', () => {
    expect(kinds(effort(20, ['chest']), effort(3, ['lats']), effort(2, ['abs']))).toEqual([
      'little abs',
      'push',
      expect.stringMatching(/^none/),
    ]);
  });

  it('name the part trained most when nothing is wrong', () => {
    const even: Muscle[] = ['chest', 'lats', 'glutes', 'quads', 'abs', 'biceps', 'shoulders_side'];
    const all = even.map((muscle) => effort(muscle === 'glutes' ? 14 : 12, [muscle]));
    expect(kinds(...all)).toEqual(['push', 'most glutes'].filter((one) => one !== 'push'));
  });
});
