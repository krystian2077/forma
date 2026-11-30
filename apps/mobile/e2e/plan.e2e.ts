import type { AccountScope } from '@/composition/AccountScope';
import { outbox } from '@/platform/db/schema/sync';

import { createPhone, reached, running, until } from './phone';
import { uuid } from './samples';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: {} }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-crypto', () => ({}));
jest.mock('@react-native-community/netinfo', () => ({}));

const person = `plan-${uuid()}`;

const told = ({ plan }: AccountScope) =>
  plan.store.plan()?.days.map(({ name, weekdays, items }) => ({
    name,
    weekdays,
    items: items.map(({ exerciseId, sets, reps }) => ({ exerciseId, sets, reps })),
  }));
const same = (a: AccountScope, b: AccountScope) =>
  JSON.stringify(told(a)) === JSON.stringify(told(b));

/** Renames it, moves, removes and adds an exercise of one's own. */
function editDay(app: AccountScope, dayId: string): string {
  const ownId = app.ownExercises.add({
    name: 'Hip thrust z kulą',
    equipment: 'other',
    main: ['glutes'],
    helping: ['hamstrings'],
    isUnilateral: false,
    setType: 'weight_reps',
  });
  const { editor } = app.plan;
  expect(editor.open(dayId)).toBe(true);
  editor.rename('Mój dzień');
  editor.move(0, 1);
  editor.removeItem(editor.view()?.items[2]?.id ?? '');
  expect(editor.add(ownId)).toBe(true);
  expect(editor.save()).toBe(true);
  return ownId;
}

function twoPrograms({ plan }: AccountScope) {
  const [first, other] = plan.store.programs();
  if (!first || !other) throw new Error('No programs');
  return [first, other] as const;
}

const firstDay = ({ plan }: AccountScope) => plan.store.plan()?.days[0]?.id ?? '';

describe('a plan on two phones', () => {
  afterEach(() => running.forEach((kill) => kill()));

  it('is used, edited, replaced and restored, and the other phone follows', async () => {
    const app = (await createPhone(person)).launch();
    const second = (await createPhone(person)).launch();
    app.start();
    second.start();
    await until(() => app.plan.store.programs().length === 10 && app.exercises.all().length > 100);
    await until(() => second.plan.store.programs().length === 10);

    const [first, other] = twoPrograms(app);
    expect(app.plan.store.use(first)).toBe(true);
    await reached(app, second, () => told(second) !== undefined && same(app, second));
    // What was sent was also accepted: nothing waits, parked because of an error.
    expect(app.local.db.select().from(outbox).all()).toEqual([]);

    const dayId = firstDay(app);
    const ownId = editDay(app, dayId);
    await reached(app, second, () => same(app, second));
    expect(second.exercises.find(ownId)?.namePl).toBe('Hip thrust z kulą');
    const workout = second.agenda.get().days.find(({ id }) => id === dayId);
    expect(workout?.exercises.at(-1)).toBe('Hip thrust z kulą');

    expect(second.plan.store.use(other)).toBe(true);
    await reached(second, app, () => same(app, second));
    expect(app.plan.store.archived()).toMatchObject([{ name: first.name }]);

    app.plan.store.restore(app.plan.store.archived()[0]?.id ?? '');
    await reached(app, second, () => same(app, second));
    expect(told(second)?.[0]?.name).toBe('Mój dzień');
  });
});
