import { MINUTE, started } from '../testing/setUpWorkout';

describe('saving a set', () => {
  it('writes it, with the totals, and goes on', () => {
    const { save, rows, storedSets, session } = started();
    expect(save('45', '12')).toEqual({ kind: 'saved', isExerciseDone: false, turn: null });
    expect(storedSets()).toMatchObject([
      { weight_g: 45_000, reps: 12, position: 0, side: 'both', is_warmup: false },
    ]);
    expect(session()).toMatchObject({ total_sets: 1, total_volume_g: 540_000 });
    expect(rows()).toEqual(['1 saved', '2 active']);
  });

  it('leaves the next fields empty', () => {
    const { store, save } = started();
    save('45', '12');
    expect(store.view()?.draft?.cells).toEqual({ 'both.kg': '', 'both.reps': '' });
  });

  it('tells when the exercise is done', () => {
    const { save } = started();
    save('45', '12');
    expect(save('45', '11')).toEqual({ kind: 'saved', isExerciseDone: true, turn: null });
  });

  it('does nothing while something is missing', () => {
    const { store, storedSets, type } = started();
    expect(store.primary()).toEqual({ kind: 'none' });
    type('45');
    expect(store.primary()).toEqual({ kind: 'moved' });
    expect(store.primary()).toEqual({ kind: 'none' });
    expect(storedSets()).toEqual([]);
  });

  it('tells when a key is refused', () => {
    const { store, type } = started();
    type('999');
    expect(store.press('9')).toBe(false);
    expect(store.press(',')).toBe(true);
  });

  it('of both sides is one set of two records', () => {
    const { store, storedSets, session, type } = started();
    store.go(1);
    for (const text of ['20', '10', '17,5', '9']) {
      type(text);
      store.primary();
    }
    expect(
      storedSets().map(({ side, weight_g, reps, position }) => [side, weight_g, reps, position]),
    ).toEqual(
      expect.arrayContaining([
        ['left', 20_000, 10, 0],
        ['right', 17_500, 9, 0],
      ]),
    );
    expect(session()).toMatchObject({ total_sets: 1, total_volume_g: 357_500 });
  });

  it('without a weight stores no weight', () => {
    const { store, storedSets, type } = started();
    store.go(2);
    type('15');
    store.primary();
    expect(storedSets()).toMatchObject([{ weight_g: null, reps: 15 }]);
  });
});

describe('a warm-up set', () => {
  it('goes first and counts nowhere', () => {
    const { store, save, rows, session, storedSets } = started();
    store.addWarmup();
    expect(rows()).toEqual(['R active', '1 future', '2 future']);
    expect(save('20', '10')).toEqual({ kind: 'saved', isExerciseDone: false, turn: null });
    expect(rows()).toEqual(['R saved', '1 active', '2 future']);
    expect(storedSets()).toMatchObject([{ is_warmup: true, position: 0 }]);
    expect(session()).toMatchObject({ total_sets: 0, total_volume_g: 0 });
  });
});

describe('an added set', () => {
  it('gives a done exercise another row', () => {
    const { store, save, rows } = started();
    save('45', '12');
    save('45', '12');
    store.addSet();
    expect(rows()).toEqual(['1 saved', '2 saved', '3 active']);
    expect(save('40', '12')).toEqual({ kind: 'saved', isExerciseDone: true, turn: null });
  });
});

describe('two added sets', () => {
  it('are two rows', () => {
    const { store, rows } = started();
    store.addSet();
    store.addSet();
    expect(rows()).toHaveLength(4);
  });
});

describe('a cell of another kind of set', () => {
  it('cannot be chosen', () => {
    const { store } = started();
    store.focus('left.kg');
    expect(store.view()?.draft?.active).toBe('both.kg');
    store.focus('both.reps');
    expect(store.view()?.draft?.active).toBe('both.reps');
  });
});

describe('correcting a saved set', () => {
  it('brings its values back and saves them in place', () => {
    const { store, save, rows, storedSets, session, type } = started();
    save('45', '12');
    store.edit({ isWarmup: false, position: 0 });
    expect(rows()).toEqual(['1 editing', '2 future']);
    expect(store.view()?.draft?.cells).toEqual({ 'both.kg': '45', 'both.reps': '12' });
    type('50');
    expect(store.primary()).toEqual({ kind: 'updated' });
    expect(storedSets()).toMatchObject([{ weight_g: 50_000, reps: 12 }]);
    expect(session()).toMatchObject({ total_volume_g: 600_000 });
    expect(rows()).toEqual(['1 saved', '2 active']);
  });

  it('keeps when the set was done', () => {
    const { store, save, storedSets, advance } = started();
    save('45', '12');
    const before = storedSets()[0]?.completed_at;
    advance(MINUTE);
    store.edit({ isWarmup: false, position: 0 });
    store.primary();
    expect(storedSets()[0]?.completed_at).toBe(before);
  });

  it('does not round a weight nobody changed', () => {
    const { store, save, storedSets, local, createStore } = started();
    save('20', '5');
    const [row] = storedSets();
    if (!row) throw new Error('no set');
    const { id, updated_at, deleted_at, version, ...payload } = row;
    // Entered in pounds on another phone.
    local.save('sets', id, { ...payload, weight_g: 20_412 });
    const again = createStore();
    again.edit({ isWarmup: false, position: 0 });
    again.primary();
    expect(storedSets()[0]?.weight_g).toBe(20_412);
    expect(store).toBeDefined();
  });

  it('does not lose what was being typed for the next set', () => {
    const { store, save, type } = started();
    save('45', '12');
    type('47,5');
    store.edit({ isWarmup: false, position: 0 });
    store.stopEditing();
    expect(store.view()?.draft?.cells['both.kg']).toBe('47,5');
  });

  it('ignores a set that does not exist', () => {
    const { store, rows } = started();
    store.edit({ isWarmup: false, position: 9 });
    expect(rows()).toEqual(['1 active', '2 future']);
  });
});

describe('deleting a set', () => {
  const slot = { isWarmup: false, position: 0 };

  it('takes it out of the totals', () => {
    const { store, save, rows, storedSets, session } = started();
    save('45', '12');
    store.remove(slot);
    expect(storedSets()).toEqual([]);
    expect(session()).toMatchObject({ total_sets: 0, total_volume_g: 0 });
    expect(rows()).toEqual(['1 active', '2 future']);
  });

  it('can be undone, to the same place', () => {
    const { store, save, rows, storedSets, session } = started();
    save('45', '12');
    save('50', '10');
    const ids = storedSets().map(({ id }) => id);
    store.remove(slot);
    expect(store.view()?.canUndo).toBe(true);
    store.undo();
    expect(storedSets().map(({ id }) => id)).toEqual(ids);
    expect(session()).toMatchObject({ total_sets: 2, total_volume_g: 1_040_000 });
    expect(rows()).toEqual(['1 saved', '2 saved']);
    expect(store.view()?.canUndo).toBe(false);
  });

  it('can be undone also for an added set', () => {
    const { store, save, rows } = started();
    save('45', '12');
    save('45', '12');
    store.addSet();
    save('45', '12');
    store.remove({ isWarmup: false, position: 2 });
    expect(rows()).toEqual(['1 saved', '2 saved']);
    store.undo();
    expect(rows()).toEqual(['1 saved', '2 saved', '3 saved']);
  });

  it('cannot be undone once the chance was let go', () => {
    const { store, save, storedSets } = started();
    save('45', '12');
    store.remove(slot);
    store.forgetUndo();
    store.undo();
    expect(storedSets()).toEqual([]);
  });

  it('never overwrites a set saved meanwhile', () => {
    const { store, save, storedSets } = started();
    save('45', '12');
    store.remove(slot);
    save('60', '5');
    store.undo();
    expect(
      storedSets()
        .map(({ weight_g }) => weight_g)
        .sort(),
    ).toEqual([45_000, 60_000]);
  });

  it('returns to the next free place when its own was taken', () => {
    const { store, save, rows, session } = started();
    save('45', '12');
    store.remove(slot);
    save('60', '5');
    store.undo();
    expect(rows()).toEqual(['1 saved', '2 saved']);
    expect(session()).toMatchObject({ total_sets: 2, total_volume_g: 840_000 });
  });

  it('cannot be undone after the workout was read again', () => {
    const { store, save, storedSets } = started();
    save('45', '12');
    store.remove(slot);
    store.reload();
    store.undo();
    expect(storedSets()).toEqual([]);
  });

  it('of the last set of both sides removes both records', () => {
    const { store, storedSets, type } = started();
    store.go(1);
    for (const text of ['20', '10', '20', '9']) {
      type(text);
      store.primary();
    }
    store.remove(slot);
    expect(storedSets()).toEqual([]);
    store.undo();
    expect(storedSets()).toHaveLength(2);
  });
});
