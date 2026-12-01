import { idOf, setUpPlan } from '../testing/setUpPlan';

describe('editing a day', () => {
  it('the first day begins a plan', () => {
    const { store, addDay, alive } = setUpPlan();
    expect(store.plan()).toBeNull();
    addDay('Góra', 'lat_pulldown', 'plank');
    expect(alive.plans()).toMatchObject([{ name: 'Mój plan', source: 'own', status: 'active' }]);
    expect(store.plan()?.days).toMatchObject([
      {
        name: 'Góra',
        items: [
          { exerciseId: idOf('lat_pulldown'), setType: 'weight_reps', sets: 3, reps: [8, 12] },
          { exerciseId: idOf('plank'), setType: 'time', reps: null, durationS: 30 },
        ],
      },
    ]);
    expect(alive.days()[0]).toMatchObject({ position: 0, estimated_minutes: 20, weekdays: [] });
  });

  it('days follow one another in the same plan', () => {
    const { addDay, alive } = setUpPlan();
    addDay('Góra', 'lat_pulldown');
    addDay(' Nogi ', 'leg_press');
    expect(alive.plans()).toHaveLength(1);
    expect(alive.days().map(({ name, position }) => `${name} ${position}`)).toEqual([
      'Góra 0',
      'Nogi 1',
    ]);
  });

  it('writes nothing before "Zapisz", and nothing after "Anuluj"', () => {
    const { addDay, editor, alive, sent } = setUpPlan();
    const id = addDay('Góra', 'lat_pulldown', 'leg_press');
    const before = [alive.days(), alive.items(), sent()];
    expect(editor.open(id)).toBe(true);
    editor.rename('Inna');
    editor.toggle(2);
    editor.removeItem(editor.view()?.items[0]?.id ?? '');
    editor.close();
    expect([alive.days(), alive.items(), sent()]).toEqual(before);
    expect(editor.view()).toBeNull();
    expect(editor.save()).toBe(false);
  });

  it('writes only what changed', () => {
    const { addDay, editor, alive, db, advance, repository } = setUpPlan();
    const id = addDay('Góra', 'lat_pulldown', 'leg_press', 'plank');
    const times = () => alive.items().map(({ updated_at }) => updated_at);
    const before = times();
    advance(1000);
    editor.open(id);
    const second = editor.view()?.items[1]?.id ?? '';
    editor.change(second, { sets: 4, reps: [6, 8], restS: 120, isUnilateral: true });
    expect(editor.save()).toBe(true);
    const after = times();
    expect(after.map((time, index) => time !== before[index])).toEqual([false, true, false]);
    expect(repository.day(id)?.items[1]).toMatchObject({
      sets: 4,
      reps: [6, 8],
      restS: 120,
      isUnilateral: true,
    });
    expect(db).toBeDefined();
  });

  it('keeps the place of a day among the others, and does not write it for nothing', () => {
    const { addDay, editor, alive, advance, store } = setUpPlan();
    const first = addDay('Góra', 'lat_pulldown');
    addDay('Nogi', 'leg_press');
    const before = alive.days()[0]?.updated_at;
    advance(1000);
    editor.open(first);
    editor.move(0, 0);
    editor.save();
    expect(alive.days()[0]?.updated_at).toBe(before);
    editor.open(first);
    editor.rename('Plecy');
    editor.save();
    expect(alive.days()[0]?.updated_at).not.toBe(before);
    expect(store.plan()?.days.map(({ name }) => name)).toEqual(['Plecy', 'Nogi']);
  });

  it('removes, moves and replaces exercises', () => {
    const { addDay, editor, repository } = setUpPlan();
    const id = addDay('Góra', 'lat_pulldown', 'leg_press', 'plank');
    editor.open(id);
    editor.move(2, 0);
    editor.replace(editor.view()?.items[1]?.id ?? '', idOf('hip_adduction'));
    editor.removeItem(editor.view()?.items[2]?.id ?? '');
    editor.save();
    expect(repository.day(id)?.items.map(({ exerciseId }) => exerciseId)).toEqual([
      idOf('plank'),
      idOf('hip_adduction'),
    ]);
  });

  it('an exercise nobody knows is not added', () => {
    const { addDay, editor } = setUpPlan();
    editor.open(addDay('Góra', 'lat_pulldown'));
    expect(editor.add('nothing')).toBe(false);
    expect(editor.replace(editor.view()?.items[0]?.id ?? '', 'nothing')).toBe(false);
    expect(editor.replace('nothing', idOf('plank'))).toBe(false);
    expect(editor.has(idOf('lat_pulldown'))).toBe(true);
    expect(editor.has(idOf('plank'))).toBe(false);
  });

  it('a day without a name cannot be saved', () => {
    const { editor, alive } = setUpPlan();
    editor.openNew(3);
    expect(editor.isNew()).toBe(true);
    expect(editor.view()?.weekdays).toEqual([3]);
    expect(editor.canSave()).toBe(false);
    expect(editor.save()).toBe(false);
    expect(alive.days()).toEqual([]);
  });

  it('removes the day with its exercises, and leaves the others', () => {
    const { addDay, editor, alive, repository, store } = setUpPlan();
    const first = addDay('Góra', 'lat_pulldown');
    addDay('Nogi', 'leg_press');
    editor.open(first);
    expect(editor.isNew()).toBe(false);
    editor.remove();
    expect(alive.days().map(({ name }) => name)).toEqual(['Nogi']);
    expect(alive.items()).toHaveLength(1);
    expect(repository.day(first)).toBeNull();
    expect(editor.open(first)).toBe(false);
    expect(store.plan()?.days).toHaveLength(1);
  });

  it('a draft is never a day, but is made of the same things', () => {
    const { editor, alive } = setUpPlan();
    const of = (key: string, sets: number) => ({
      exerciseId: idOf(key),
      sets,
      reps: [5, 8] as const,
    });
    editor.openDraft('Na szybko', [of('lat_pulldown', 4), of('nothing', 2), of('leg_press', 2)]);
    expect(editor.view()).toMatchObject({
      name: 'Na szybko',
      items: [
        { exerciseId: idOf('lat_pulldown'), sets: 4, reps: [5, 8] },
        { exerciseId: idOf('leg_press'), sets: 2 },
      ],
    });
    editor.close();
    expect(alive.days()).toEqual([]);
  });

  it('tells its screen about every change', () => {
    const { addDay, editor } = setUpPlan();
    const id = addDay('Góra');
    const heard = jest.fn();
    const stop = editor.subscribe(heard);
    editor.open(id);
    editor.rename('Dół');
    editor.close();
    editor.close();
    expect(heard).toHaveBeenCalledTimes(3);
    stop();
    editor.open(id);
    expect(heard).toHaveBeenCalledTimes(3);
  });
});

describe('adding to the plan from elsewhere', () => {
  it('puts the exercise at the end of the day', () => {
    const { addDay, store, repository } = setUpPlan();
    const id = addDay('Góra', 'lat_pulldown');
    expect(store.has(idOf('leg_press'))).toBe(false);
    expect(store.add(id, idOf('leg_press'), { sets: 4, reps: [5, 8] })).toBe(true);
    expect(repository.day(id)?.items.at(-1)).toMatchObject({ sets: 4, reps: [5, 8] });
    expect(store.has(idOf('leg_press'))).toBe(true);
    expect(store.add('nothing', idOf('leg_press'), {})).toBe(false);
    expect(store.add(id, 'nothing', {})).toBe(false);
  });

  it('replaces an exercise for good', () => {
    const { addDay, store, repository } = setUpPlan();
    const id = addDay('Góra', 'lat_pulldown', 'leg_press');
    const item = repository.day(id)?.items[0]?.id ?? '';
    expect(store.replace(item, idOf('close_grip_pulldown'))).toBe(true);
    expect(repository.day(id)?.items.map(({ exerciseId }) => exerciseId)).toEqual([
      idOf('close_grip_pulldown'),
      idOf('leg_press'),
    ]);
    expect(store.replace('nothing', idOf('plank'))).toBe(false);
    expect(store.replace(item, 'nothing')).toBe(false);
  });
});
