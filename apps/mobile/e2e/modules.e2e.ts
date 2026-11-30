import type { AccountScope } from '@/composition/AccountScope';
import { outbox } from '@/platform/db/schema/sync';

import { createPhone, reached, running } from './phone';
import { uuid } from './samples';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: {} }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-crypto', () => ({}));
jest.mock('@react-native-community/netinfo', () => ({}));

const person = `modules-${uuid()}`;
const FORM = {
  abbr: 'Mg',
  color: 'purple',
  dose: 200_500,
  unit: 'mg',
  days: 'weekdays',
  weekdays: [1, 4],
  left: 24,
} as const;

/** One of every moment of a day, with a reminder where there is an hour. */
function addSupplements({ supplements }: AccountScope) {
  const hours = { morning: '08:00', pre: null, lunch: '13:00', post: null, evening: '21:30' };
  for (const when of ['morning', 'pre', 'lunch', 'post', 'evening'] as const) {
    const time = hours[when];
    const note = when === 'pre' ? '' : 'Po jedzeniu';
    const hasReminder = time !== null;
    supplements.save(null, { ...FORM, name: `Magnez ${when}`, when, time, note, hasReminder });
  }
}

const RECIPE = {
  title: 'Kurczak z ryżem',
  category: 'afterWorkout' as const,
  minutes: 25,
  servings: 2,
  kcal: 520,
  protein: null,
  carbs: null,
  fat: null,
  ingredients: [
    { name: 'Pierś z kurczaka', qty: 400_000, unit: 'g' },
    { name: 'Sól', qty: 0, unit: '' },
  ],
  steps: ['Podsmaż 6–7 minut.', 'Podawaj.'],
};

const told = ({ supplements, recipes, person: self }: AccountScope) => {
  const { supplements: all, taken } = supplements.view();
  return JSON.stringify([all, taken, recipes.all(), self.view()?.name]);
};
const same = (a: AccountScope, b: AccountScope) => told(a) === told(b);

describe('supplements and recipes on two phones', () => {
  afterEach(() => running.forEach((kill) => kill()));

  it('are added, ticked off, corrected and removed, and the other phone follows', async () => {
    const app = (await createPhone(person)).launch();
    const second = (await createPhone(person)).launch();
    app.start();
    second.start();

    addSupplements(app);
    app.recipes.save(null, RECIPE);
    await reached(app, second, () => second.supplements.view().supplements.length === 5);
    await reached(app, second, () => same(app, second));
    // What was sent was also accepted: nothing waits, parked because of an error.
    expect(app.local.db.select().from(outbox).all()).toEqual([]);
    expect(second.recipes.all()).toMatchObject([RECIPE]);

    const id = second.supplements.view().supplements[0]?.id ?? '';
    second.supplements.toggle(id, '2026-11-30');
    await reached(second, app, () => app.supplements.view().taken.length === 1);
    await reached(second, app, () => same(app, second));
    expect(app.supplements.view().supplements.find((one) => one.id === id)?.left).toBe(23);

    app.supplements.toggle(id, '2026-11-30');
    const recipe = app.recipes.all()[0];
    app.recipes.save(recipe?.id ?? '', { ...RECIPE, title: 'Rosół', steps: [], ingredients: [] });
    await reached(app, second, () => second.recipes.all()[0]?.title === 'Rosół');
    await reached(app, second, () => second.supplements.view().taken.length === 0);

    app.recipes.remove(recipe?.id ?? '');
    app.supplements.remove(id);
    await reached(app, second, () => second.recipes.all().length === 0);
    await reached(app, second, () => second.supplements.view().supplements.length === 4);
    for (const phone of [app, second]) {
      expect(phone.local.db.select().from(outbox).all()).toEqual([]);
    }
  });
});
