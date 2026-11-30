import { contentItems } from '@/platform/db/schema/content';
import { eq } from 'drizzle-orm';

import { exercises, idOf, setUpPlan } from '../testing/setUpPlan';

describe('ready-made plans', () => {
  it('are read from the content, the withdrawn ones left out', () => {
    const { store, db } = setUpPlan();
    expect(store.programs()).toHaveLength(10);
    expect(store.programs()[0]?.daysPerWeek).toBe(2);
    const [first] = store.programs();
    db.update(contentItems)
      .set({ is_retired: true })
      .where(eq(contentItems.id, first?.id ?? ''))
      .run();
    store.refresh();
    expect(store.programs()).toHaveLength(9);
  });

  it('every one of them can be used, with every exercise it names', () => {
    const { store, alive } = setUpPlan();
    for (const program of store.programs()) {
      expect(store.use(program)).toBe(true);
      const named = program.days.flatMap(({ items }) => items).length;
      const plan = store.plan();
      expect(plan?.name).toBe(program.name);
      expect(plan?.days.flatMap(({ items }) => items)).toHaveLength(named);
      const weekdays = plan?.days.flatMap((day) => day.weekdays) ?? [];
      expect([...weekdays].sort()).toEqual([...program.weekdays].sort());
    }
    expect(alive.plans().filter(({ status }) => status === 'active')).toHaveLength(1);
  });

  it('keep their sets, repetitions, time and rest', () => {
    const { store, program } = setUpPlan();
    store.use(program(/Bez sprzętu/));
    expect(store.plan()?.days[0]?.items[0]).toMatchObject({ sets: 3, reps: [12, 20], restS: 120 });
    const plank = store
      .plan()
      ?.days[0]?.items.find(({ exerciseId }) => exerciseId === idOf('plank'));
    expect(plank).toMatchObject({ setType: 'time', durationS: 30, reps: null });
  });

  it('the plan from before goes to the archive and comes back', () => {
    const { store, addDay, program, advance, alive } = setUpPlan();
    addDay('Moja góra', 'lat_pulldown');
    advance(1000);
    store.use(program(/Full Body/));
    expect(alive.plans()[0]).toMatchObject({ status: 'archived' });
    expect(alive.plans()[1]).toMatchObject({
      source: 'program',
      program_id: program(/Full Body/).id,
      program_version: 1,
      length_weeks: 8,
      start_date: '2026-11-30',
    });
    expect(store.archived()).toMatchObject([{ name: 'Mój plan', days: 1 }]);

    advance(1000);
    store.restore(store.archived()[0]?.id ?? '');
    expect(store.plan()).toMatchObject({ name: 'Mój plan', days: [{ name: 'Moja góra' }] });
    expect(store.archived().map(({ name }) => name)).toEqual(['Full Body A/B']);
    expect(alive.plans()[0]).toMatchObject({ status: 'active', archived_at: null });
  });

  it('restoring what is gone or already here changes nothing', () => {
    const { store, addDay, sent } = setUpPlan();
    addDay('Góra', 'lat_pulldown');
    const before = sent();
    store.restore('nothing');
    store.restore(store.plan()?.id ?? '');
    expect(store.plan()?.name).toBe('Mój plan');
    expect(sent()).toEqual(before);
  });

  it('the newest of the archived plans comes first', () => {
    const { store, program, advance } = setUpPlan();
    for (const name of [/Full Body/, /Hantle/, /6×/]) {
      advance(1000);
      store.use(program(name));
    }
    expect(store.archived().map(({ name }) => name)).toEqual(['Hantle w domu', 'Full Body A/B']);
  });

  it('before the library has arrived nothing is replaced by an empty plan', () => {
    const { store, addDay, program, alive } = setUpPlan({ ...exercises, byKey: () => null });
    addDay('Góra');
    expect(store.use(program(/Full Body/))).toBe(false);
    expect(store.take(program(/Full Body/), program(/Full Body/).days[0]?.key ?? '')).toBeNull();
    expect(alive.plans()).toHaveLength(1);
    expect(alive.days()).toHaveLength(1);
  });
});

describe('a single day of a program', () => {
  it('joins the plan on the day the program suggests, or on a free one', () => {
    const { store, addDay, editor, program } = setUpPlan();
    editor.open(addDay('Góra', 'lat_pulldown'));
    editor.toggle(1);
    editor.save();
    const days = program(/Full Body/).days;
    const taken = store.take(program(/Full Body/), days[0]?.key ?? '');
    expect(taken?.weekdays).toEqual([5]);
    store.take(program(/Full Body/), days[0]?.key ?? '');
    expect(store.plan()?.days.map(({ weekdays }) => weekdays)).toEqual([[1], [5], [2]]);
    expect(store.plan()?.name).toBe('Mój plan');
    expect(store.archived()).toEqual([]);
  });

  it('begins a plan when there is none', () => {
    const { store, program } = setUpPlan();
    store.take(program(/Full Body/), program(/Full Body/).days[0]?.key ?? '');
    expect(store.plan()).toMatchObject({ name: 'Mój plan', days: [{ weekdays: [1] }] });
    expect(store.take(program(/Full Body/), 'nothing')).toBeNull();
  });
});
