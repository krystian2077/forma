import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';

import { ReminderStore, type Notifier } from '../application/ReminderStore';
import type { Trigger } from '../domain/schedule';
import { createSqliteReminders } from './sqliteReminders';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const CREATINE = { title: ' Kreatyna ', time: '08:00', weekdays: [1, 3] } as const;

function setUp({ isAllowed = true } = {}) {
  const { local } = createLocalDatabase();
  let allowed = isAllowed;
  let count = 0;
  const asked = jest.fn();
  const scheduled: (readonly Trigger[])[] = [];
  const onCrash = jest.fn();
  const notifier: Notifier = {
    isAllowed: () => Promise.resolve(allowed),
    ask: () => {
      asked();
      return Promise.resolve(allowed);
    },
    clear: () => {
      scheduled.push([]);
      return Promise.resolve();
    },
    replace: (triggers) => {
      scheduled.push(triggers);
      return Promise.resolve();
    },
  };
  const repository = createSqliteReminders({
    local,
    ids: { next: () => `r-${(count += 1)}` },
    now: () => count,
  });
  const store = new ReminderStore({ repository, notifier, onCrash });
  const rings = () => (scheduled.at(-1) ?? []).map(({ id }) => id);
  const allow = (next: boolean) => {
    allowed = next;
  };
  return { local, store, rings, scheduled, asked, allow, notifier, onCrash };
}

it('asks the system when the first one is made, and rings', async () => {
  const { store, rings, asked } = setUp();
  expect(await store.add(CREATINE)).toBe(true);
  await settle();
  expect(asked).toHaveBeenCalledTimes(1);
  expect(store.all()).toEqual([
    { id: 'r-1', title: 'Kreatyna', time: '08:00', weekdays: [1, 3], isEnabled: true },
  ]);
  expect(rings()).toEqual(['r-1:1', 'r-1:3']);
});

it('rings from the moment the person says yes', async () => {
  const { store, rings, allow, notifier } = setUp({ isAllowed: false });
  notifier.ask = () => {
    allow(true);
    return Promise.resolve(true);
  };
  expect(await store.add(CREATINE)).toBe(true);
  await settle();
  expect(rings()).toHaveLength(2);
});

it('never asks by itself', async () => {
  const { store, asked } = setUp();
  store.start();
  await store.isAllowed();
  await settle();
  expect(asked).not.toHaveBeenCalled();
});

it('without a permission it is kept, and rings once there is one', async () => {
  const { store, scheduled, rings, allow } = setUp({ isAllowed: false });
  expect(await store.add(CREATINE)).toBe(false);
  await settle();
  expect(store.all()).toHaveLength(1);
  expect(scheduled).toEqual([]);
  allow(true);
  store.start();
  await settle();
  expect(rings()).toEqual(['r-1:1', 'r-1:3']);
});

it('is switched off and on, and removed', async () => {
  const { store, rings } = setUp();
  await store.add(CREATINE);
  store.setEnabled('r-1', false);
  await settle();
  expect(rings()).toEqual([]);
  store.setEnabled('r-1', true);
  await settle();
  expect(rings()).toHaveLength(2);
  store.remove('r-1');
  await settle();
  expect(store.all()).toEqual([]);
  expect(rings()).toEqual([]);
  store.setEnabled('r-1', true);
  expect(store.all()).toEqual([]);
});

it('one that came from another phone rings here as well', async () => {
  const { local, store, rings } = setUp();
  const heard = jest.fn();
  store.subscribe(heard);
  local.save('reminders', 'other', {
    created_at: 1,
    title: 'Witamina D',
    time: '20:30',
    weekdays: [7],
    enabled: true,
    kind: 'custom',
  });
  await settle();
  expect(rings()).toEqual(['other:7']);
  expect(heard).toHaveBeenCalledTimes(1);
});

it('those of supplements are left to their module', () => {
  const { local, store } = setUp();
  const row = { created_at: 1, title: 'X', time: '08:00', weekdays: [1], enabled: true };
  local.save('reminders', 's', { ...row, kind: 'supplement' });
  expect(store.all()).toEqual([]);
  store.setEnabled('s', false);
});

it('replaces one after another, and the last one stays', async () => {
  const { store, notifier, rings, scheduled } = setUp();
  let release: () => void = () => undefined;
  const keep = notifier.replace;
  let isFirst = true;
  notifier.replace = async (triggers) => {
    if (isFirst) {
      isFirst = false;
      await new Promise<void>((resolve) => (release = resolve));
    }
    return keep(triggers);
  };
  await store.add(CREATINE);
  store.setEnabled('r-1', false);
  await settle();
  expect(scheduled).toEqual([]);
  release();
  await settle();
  expect(rings()).toEqual([]);
  expect(scheduled.length).toBeGreaterThan(1);
});

it('nothing rings after signing out, whatever changes afterwards', async () => {
  const { local, store, rings } = setUp();
  await store.add(CREATINE);
  store.close();
  await settle();
  expect(rings()).toEqual([]);
  local.remove('reminders', 'r-1');
  store.start();
  await settle();
  expect(rings()).toEqual([]);
});

it('a failure of the phone is reported and does not stop the next one', async () => {
  const { store, notifier, rings, onCrash } = setUp();
  const keep = notifier.replace;
  notifier.replace = () => Promise.reject(new Error('full'));
  await store.add(CREATINE);
  await settle();
  expect(onCrash).toHaveBeenCalled();
  notifier.replace = keep;
  store.start();
  await settle();
  expect(rings()).toHaveLength(2);
});
