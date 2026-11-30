import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';
import { screenLayouts } from '@/platform/db/schema/account';
import { naturalId } from '@/platform/ids/ids';

import { LayoutStore } from '../application/LayoutStore';
import { createSqliteLayouts } from './sqliteLayouts';

const USER = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21';

function setUp() {
  const { local } = createLocalDatabase();
  let now = 100;
  const open = () =>
    new LayoutStore(createSqliteLayouts({ local, userId: USER, now: () => (now += 1) }));
  const store = open();
  const told = (one = store) =>
    one
      .cards('home')
      .map(({ type, size }) => `${type} ${size}`)
      .join(', ');
  return { local, store, open, told };
}

const DEFAULT = 'thisWeek large, plan large';

it('begins with the default, without writing anything', () => {
  const { local, told } = setUp();
  expect(told()).toBe(DEFAULT);
  expect(local.db.select().from(screenLayouts).all()).toEqual([]);
});

it('keeps every change, also for the next start', () => {
  const { store, open, told } = setUp();
  store.add('home', 'weekGoal', 'small');
  store.move('home', 'weekGoal', 'thisWeek');
  store.resize('home', 'plan', 'small');
  store.configure('home', 'weekGoal', { a: 1 });
  expect(told()).toBe('weekGoal small, thisWeek large, plan small');
  expect(told(open())).toBe(told());
  expect(open().cards('home')[0]?.config).toEqual({ a: 1 });
  store.remove('home', 'thisWeek');
  expect(told()).toBe('weekGoal small, plan small');
  expect(store.cards('history')).toHaveLength(1);
});

it('an emptied screen stays empty, a restored one is the default', () => {
  const { store, told } = setUp();
  store.remove('home', 'thisWeek');
  store.remove('home', 'plan');
  expect(told()).toBe('');
  store.restore('home');
  expect(told()).toBe(DEFAULT);
});

it('has one row for a screen, with the same id on every phone', () => {
  const { local, store } = setUp();
  store.remove('home', 'plan');
  store.remove('home', 'thisWeek');
  store.remove('history', 'pinned');
  const rows = local.db.select().from(screenLayouts).all();
  expect(rows.map(({ id }) => id).sort()).toEqual(
    ['home', 'history'].map((screen) => naturalId(USER, 'screen_layouts', screen)).sort(),
  );
  expect(rows.find(({ screen }) => screen === 'home')?.created_at).toBe(101);
});

it('tells about changes, also of another phone, and gives the same list until then', () => {
  const { local, store, told } = setUp();
  const listener = jest.fn();
  store.subscribe(listener);
  expect(store.cards('home')).toBe(store.cards('home'));
  local.save('screen_layouts', naturalId(USER, 'screen_layouts', 'home'), {
    created_at: 1,
    screen: 'home',
    cards: [
      { type: 'future', size: 'small', config: {} },
      { type: 'plan', size: 'huge', config: {} },
      { type: 'plan', size: 'small', config: {} },
    ],
  });
  local.save('settings', naturalId(USER, 'settings', 'a'), { created_at: 1, key: 'a', value: 1 });
  expect(listener).toHaveBeenCalledTimes(1);
  expect(told()).toBe('future small, plan large');
  store.resize('home', 'plan', 'small');
  // A card this version does not know survives the change.
  expect(told()).toBe('future small, plan small');
});
