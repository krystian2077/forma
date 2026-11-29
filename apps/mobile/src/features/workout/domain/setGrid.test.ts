import {
  activeSlot,
  isComplete,
  nextPosition,
  quickRepeat,
  rowsOf,
  withoutSlot,
  type GridInput,
  type SavedSet,
} from './setGrid';

const set = (position: number, changes: Partial<SavedSet> = {}): SavedSet => ({
  position,
  isWarmup: false,
  values: { both: { grams: 45_000, reps: 12 } },
  ...changes,
});
const warmup = (position: number) => set(position, { isWarmup: true });

const grid = (changes: Partial<GridInput> = {}): GridInput => ({
  planned: 3,
  extra: 0,
  openWarmups: 0,
  saved: [],
  editing: null,
  ...changes,
});

const labels = (input: GridInput) => rowsOf(input).map(({ label, state }) => `${label} ${state}`);

describe('the rows', () => {
  it('are as many as the plan says, the first one active', () => {
    expect(labels(grid())).toEqual(['1 active', '2 future', '3 future']);
  });

  it('are at least one, also without a plan', () => {
    expect(labels(grid({ planned: 0 }))).toEqual(['1 active']);
  });

  it('move on with every saved set', () => {
    expect(labels(grid({ saved: [set(0)] }))).toEqual(['1 saved', '2 active', '3 future']);
  });

  it('have nothing active when everything is saved', () => {
    const done = grid({ saved: [set(0), set(1), set(2)] });
    expect(labels(done)).toEqual(['1 saved', '2 saved', '3 saved']);
    expect(activeSlot(done)).toBeNull();
    expect(isComplete(done)).toBe(true);
  });

  it('grow by an added set', () => {
    const more = grid({ saved: [set(0), set(1), set(2)], extra: 1 });
    expect(labels(more).at(-1)).toBe('4 active');
    expect(isComplete(more)).toBe(false);
  });

  it('show every saved set, even when the plan became shorter', () => {
    expect(labels(grid({ planned: 1, saved: [set(0), set(1)] }))).toEqual(['1 saved', '2 saved']);
  });

  it('are numbered from one whatever positions were stored', () => {
    expect(labels(grid({ saved: [set(4), set(2)] }))).toEqual(['1 saved', '2 saved', '3 active']);
  });
});

describe('the order of saved rows', () => {
  it('is the order of positions, not of storage', () => {
    const second = set(4, { values: { both: { grams: 1, reps: 1 } } });
    const rows = rowsOf(grid({ saved: [second, set(2)] }));
    expect(rows.map(({ values }) => values?.both?.reps)).toEqual([12, 1, undefined]);
    expect(quickRepeat(grid({ saved: [second, set(2)] }), null)?.values).toEqual(second.values);
  });
});

describe('warm-up sets', () => {
  it('come before the working ones, without a number', () => {
    const input = grid({ saved: [set(0), warmup(0)] });
    expect(labels(input)).toEqual(['R saved', '1 saved', '2 active', '3 future']);
  });

  it('are done first when one was added', () => {
    expect(labels(grid({ openWarmups: 1 }))).toEqual([
      'R active',
      '1 future',
      '2 future',
      '3 future',
    ]);
  });

  it('are done first also when working sets are already there', () => {
    const input = grid({ saved: [set(0)], openWarmups: 1 });
    expect(activeSlot(input)).toEqual({ isWarmup: true, position: 0 });
  });

  it('do not count as working sets', () => {
    const input = grid({ planned: 1, saved: [warmup(0)] });
    expect(isComplete(input)).toBe(false);
    expect(isComplete(grid({ planned: 1, saved: [set(0)], openWarmups: 1 }))).toBe(false);
  });
});

describe('the place of the next set', () => {
  it.each([
    ['the beginning', [], { isWarmup: false, position: 0 }],
    ['after the last one', [set(0), set(1)], { isWarmup: false, position: 2 }],
    // A deleted set may come back, so its place stays free.
    ['never a place used before', [set(0), set(5)], { isWarmup: false, position: 6 }],
  ])('is %s', (_, saved, expected) => {
    expect(activeSlot(grid({ saved }))).toEqual(expected);
  });

  it('is counted apart for warm-up sets', () => {
    expect(nextPosition([set(0), set(1), warmup(0)], true)).toBe(1);
    expect(nextPosition([set(0), set(1)], true)).toBe(0);
  });
});

describe('editing', () => {
  it('makes the chosen saved set active', () => {
    const input = grid({ saved: [set(0), set(1)], editing: { isWarmup: false, position: 0 } });
    expect(labels(input)).toEqual(['1 editing', '2 saved', '3 future']);
    expect(activeSlot(input)).toEqual({ isWarmup: false, position: 0 });
  });

  it('tells a warm-up set from a working one with the same position', () => {
    const input = grid({ saved: [warmup(0), set(0)], editing: { isWarmup: true, position: 0 } });
    expect(labels(input).slice(0, 2)).toEqual(['R editing', '1 saved']);
  });

  it('of a set that is gone is over', () => {
    const input = grid({ editing: { isWarmup: false, position: 7 } });
    expect(activeSlot(input)).toEqual({ isWarmup: false, position: 0 });
  });
});

describe('deleting', () => {
  it('of a planned set leaves its row to be done again', () => {
    const before = grid({ saved: [set(0), set(1)] });
    const after = withoutSlot(before, { isWarmup: false, position: 0 });
    expect(labels(after)).toEqual(['1 saved', '2 active', '3 future']);
  });

  it('of an added set takes its row away', () => {
    const before = grid({ planned: 1, extra: 1, saved: [set(0), set(1)] });
    const after = withoutSlot(before, { isWarmup: false, position: 1 });
    expect(labels(after)).toEqual(['1 saved']);
  });

  it('of a warm-up set takes its row away', () => {
    const after = withoutSlot(grid({ saved: [warmup(0)] }), { isWarmup: true, position: 0 });
    expect(labels(after)).toEqual(['1 active', '2 future', '3 future']);
  });

  it('of a warm-up set keeps the added working row', () => {
    const before = grid({ planned: 1, extra: 1, saved: [warmup(0)] });
    const after = withoutSlot(before, { isWarmup: true, position: 0 });
    expect(labels(after)).toEqual(['1 active', '2 future']);
  });

  it('ends editing of the deleted set', () => {
    const slot = { isWarmup: false, position: 0 };
    expect(withoutSlot(grid({ saved: [set(0)], editing: slot }), slot).editing).toBeNull();
  });

  it('of something that is not there changes nothing', () => {
    const before = grid({ extra: 1 });
    expect(withoutSlot(before, { isWarmup: false, position: 3 })).toBe(before);
  });
});

describe('the shortcut', () => {
  const last = { both: { grams: 40_000, reps: 10 } };

  it('repeats the previous working set', () => {
    const second = set(1, { values: { both: { grams: 50_000, reps: 8 } } });
    expect(quickRepeat(grid({ saved: [set(0), second] }), last)).toEqual({
      kind: 'set',
      number: 2,
      values: second.values,
    });
  });

  it('offers the last workout for the first set', () => {
    expect(quickRepeat(grid(), last)).toEqual({ kind: 'last', values: last });
  });

  it('has nothing to offer without a last workout', () => {
    expect(quickRepeat(grid(), null)).toBeNull();
  });

  it('ignores warm-up sets, as a source and as a target', () => {
    expect(quickRepeat(grid({ saved: [warmup(0)] }), last)?.kind).toBe('last');
    expect(quickRepeat(grid({ saved: [set(0)], openWarmups: 1 }), last)).toBeNull();
  });

  it('is not there when everything is done or a set is being edited', () => {
    expect(quickRepeat(grid({ planned: 1, saved: [set(0)] }), last)).toBeNull();
    const editing = { isWarmup: false, position: 0 };
    expect(quickRepeat(grid({ saved: [set(0)], editing }), last)).toBeNull();
  });
});
