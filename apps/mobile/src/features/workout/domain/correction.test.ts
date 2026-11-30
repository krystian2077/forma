import {
  activeDraft,
  addExercise,
  addSet,
  clear,
  erase,
  finished,
  lengthen,
  moveExercise,
  pressKey,
  removeSet,
  startAt,
  stopTyping,
  touch,
  type CorrectedExercise,
  type Correction,
} from './correction';
import { draftOf, type Key } from './setDraft';

const shape = { kind: 'weight_reps', isUnilateral: false } as const;

const exercise = (key: string, ...sets: [number, number][]): CorrectedExercise => ({
  key,
  exerciseId: `id of ${key}`,
  name: key,
  isNew: false,
  shape,
  sets: sets.map(([kg, reps], position) => ({
    key: `${key}${position}`,
    ids: {},
    isWarmup: false,
    position,
    draft: draftOf(shape, { both: { grams: kg * 1000, reps } }),
  })),
});

const before: Correction = {
  id: 'workout',
  name: 'Góra',
  startedAt: new Date(2026, 10, 23, 17, 5),
  seconds: 6720,
  exercises: [exercise('row', [45, 12], [45, 11]), exercise('press', [25, 10])],
  active: null,
};

const type = (correction: Correction, text: string) =>
  [...text].reduce((now, key) => pressKey(now, key as Key).correction, correction);
const touched = (cell: 'both.kg' | 'both.reps' = 'both.kg', set = 'row1') =>
  touch(before, { exercise: 'row', set, cell });
const cells = (correction: Correction, set = 1) =>
  Object.values(correction.exercises[0]?.sets[set]?.draft.cells ?? {}).join('×');

describe('correcting a set', () => {
  it('nothing is typed before a cell is touched', () => {
    expect(activeDraft(before)).toBeNull();
    expect(pressKey(before, '4')).toEqual({ correction: before, isRefused: true });
    expect(erase(before)).toBe(before);
  });

  it('the first digit replaces, the next ones follow', () => {
    expect(cells(type(touched(), '47,5'))).toBe('47,5×11');
    expect(cells(type(touched('both.reps'), '9'))).toBe('45×9');
  });

  it('coming back to a cell replaces it again', () => {
    const typed = type(touched(), '50');
    const away = touch(typed, { exercise: 'row', set: 'row0', cell: 'both.kg' });
    const back = touch(away, { exercise: 'row', set: 'row1', cell: 'both.kg' });
    expect(cells(type(back, '6'))).toBe('6×11');
  });

  it('touching the cell that is being typed does not lose the digits', () => {
    const typed = type(touched(), '4');
    const again = touch(typed, { exercise: 'row', set: 'row1', cell: 'both.kg' });
    expect(cells(type(again, '2'))).toBe('42×11');
  });

  it('refuses a key that has no place', () => {
    expect(pressKey(touched('both.reps'), ',').isRefused).toBe(true);
  });

  it('erases and clears', () => {
    expect(cells(erase(touched()))).toBe('4×11');
    expect(cells(clear(touched()))).toBe('×11');
  });

  it('touches no other set', () => {
    const after = type(touched(), '99');
    expect(cells(after, 0)).toBe('45×12');
    expect(after.exercises[1]).toBe(before.exercises[1]);
  });
});

describe('correcting what there is', () => {
  it('removes a set, and stops typing only in that one', () => {
    const removed = removeSet(touched(), 'row', 'row1');
    expect(removed.exercises[0]?.sets.map(({ key }) => key)).toEqual(['row0']);
    expect(removed.active).toBeNull();
    expect(removeSet(touched(), 'row', 'row0').active).not.toBeNull();
  });

  it('adds a set after the last one and starts typing it', () => {
    const added = addSet(before, 'row', 'new');
    expect(added.exercises[0]?.sets.at(-1)).toMatchObject({ key: 'new', position: 2, ids: {} });
    expect(added.active).toEqual({ exercise: 'row', set: 'new' });
    expect(cells(type(added, '50'), 2)).toBe('50×');
  });

  it('a place that was freed is not used twice', () => {
    const added = addSet(removeSet(before, 'row', 'row0'), 'row', 'new');
    expect(added.exercises[0]?.sets.map(({ position }) => position)).toEqual([1, 2]);
  });

  it('adds no set to an exercise it does not understand', () => {
    const odd = { ...before, exercises: [{ ...exercise('plank'), shape: null }] };
    expect(addSet(odd, 'plank', 'new')).toEqual(odd);
  });

  it('adds an exercise at the end', () => {
    const added = addExercise(before, exercise('curl'));
    expect(added.exercises.map(({ key }) => key)).toEqual(['row', 'press', 'curl']);
  });

  it.each([
    [0, 1, 'press,row'],
    [1, 0, 'press,row'],
    [0, 0, 'row,press'],
    [0, 5, 'row,press'],
    [5, 0, 'row,press'],
  ])('moves an exercise from %i to %i', (from, to, expected) => {
    const keys = moveExercise(before, from, to).exercises.map(({ key }) => key);
    expect(keys.join()).toBe(expected);
  });

  it('moves the beginning and the length', () => {
    const date = new Date(2026, 10, 22, 8, 0);
    expect(startAt(before, date).startedAt).toBe(date);
    expect(lengthen(before, 5).seconds).toBe(7020);
    expect(lengthen(before, -5).seconds).toBe(6420);
  });

  it('lasts between a minute and a day', () => {
    expect(lengthen(before, -500).seconds).toBe(60);
    expect(lengthen(before, 5000).seconds).toBe(86_400);
  });
});

describe('what is saved', () => {
  it('is everything that was typed', () => {
    const result = finished(type(touched(), '47,5'));
    expect(result?.[0]?.sets.map(({ values }) => values.both)).toEqual([
      { grams: 45_000, reps: 12 },
      { grams: 47_500, reps: 11 },
    ]);
  });

  it('leaves out a set that stayed empty', () => {
    expect(finished(addSet(before, 'row', 'new'))?.[0]?.sets).toHaveLength(2);
  });

  it('waits for a set that is half typed', () => {
    expect(finished(type(addSet(before, 'row', 'new'), '50'))).toBeNull();
    expect(finished(clear(touched()))).toBeNull();
  });

  it('stopping to type changes no number', () => {
    const typed = type(touched(), '4');
    expect(stopTyping(typed).exercises).toBe(typed.exercises);
  });
});
