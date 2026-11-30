import bundled from '@/platform/content/bundled.json';
import { contentItems } from '@/platform/db/schema/content';
import { planDays, planItems, plans } from '@/platform/db/schema/plan';
import { outbox } from '@/platform/db/schema/sync';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';

import { DayEditor } from '../application/DayEditor';
import { PlanStore } from '../application/PlanStore';
import type { PlanExercise, PlanExercises } from '../application/ports';
import { createSqlitePlan } from '../infrastructure/sqlitePlan';

const NOW = new Date(2026, 10, 30, 12).getTime();

const known = new Map<string, PlanExercise>(
  bundled.exercises.map(({ id, data }) => [
    data.base_key,
    {
      id,
      name: data.name_pl,
      equipment: data.equipment,
      setType: data.default_set_type as PlanExercise['setType'],
      isUnilateral: data.unilateral,
    },
  ]),
);

/** The whole library of the app, so that programs are copied as on the phone. */
export const exercises: PlanExercises = {
  byKey: (key) => known.get(key) ?? null,
  find: (id) => [...known.values()].find((one) => one.id === id) ?? null,
};

export const idOf = (key: string): string => known.get(key)?.id ?? '';

export function setUpPlan(from: PlanExercises = exercises) {
  const phone = createLocalDatabase(NOW);
  const { local, db } = phone;
  let count = 0;
  let now = NOW;
  const ids = { next: () => `id-${(count += 1)}` };
  const advance = (milliseconds: number) => {
    now += milliseconds;
    phone.setTime(now);
  };
  bundled.programs.forEach(({ id, data }) =>
    db.insert(contentItems).values({ id, kind: 'programs', data }).run(),
  );
  const repository = createSqlitePlan({ local, ids, now: () => now, ownName: 'Mój plan' });
  const clock = { now: () => new Date(now) };
  const store = new PlanStore({ repository, exercises: from, ids, clock });
  local.subscribe(() => store.refresh());
  const editor = new DayEditor({ repository, exercises: from, ids });
  const program = (name: RegExp) => {
    const found = store.programs().find((one) => name.test(one.name));
    if (!found) throw new Error(`No program ${name}`);
    return found;
  };
  /** A day with these exercises, saved. Its id. */
  const addDay = (name: string, ...keys: string[]) => {
    editor.openNew(null);
    editor.rename(name);
    keys.forEach((key) => editor.add(idOf(key)));
    const id = editor.view()?.id ?? '';
    editor.save();
    return id;
  };
  const alive = {
    plans: () => db.select().from(plans).all(),
    days: () =>
      db
        .select()
        .from(planDays)
        .all()
        .filter((row) => row.deleted_at === null),
    items: () =>
      db
        .select()
        .from(planItems)
        .all()
        .filter((row) => row.deleted_at === null),
  };
  const sent = () =>
    db
      .select()
      .from(outbox)
      .all()
      .map(({ seq }) => seq);
  return { ...phone, repository, store, editor, advance, program, addDay, alive, sent };
}
