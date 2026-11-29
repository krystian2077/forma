import { ACCENT_NAMES } from '@forma/design';

import { outbox } from '@/platform/db/schema/sync';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';
import { naturalId } from '@/platform/ids/ids';

import { SettingsStore } from '../application/SettingsStore';
import { SETTINGS } from '../domain/registry';
import { createMemorySettingsRepository } from './memorySettingsRepository';
import {
  createSqliteProfileReader,
  createSqliteSettingsRepository,
} from './sqliteSettingsRepository';

jest.mock('expo-crypto', () => ({}));

const userId = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21';

function setUp() {
  const phone = createLocalDatabase(1_000);
  const clock = { now: () => new Date(1_000) };
  const repository = createSqliteSettingsRepository({ local: phone.local, userId, clock });
  return { ...phone, repository };
}

describe.each([
  ['memory', () => createMemorySettingsRepository()],
  ['SQLite', () => setUp().repository],
])('settings kept in %s', (_, create) => {
  it('are at first the defaults', () => {
    const store = new SettingsStore(create());
    expect(store.get('appearance.accent')).toBe('blue');
    expect(store.getFlag('modules.restTimer')).toBeUndefined();
  });

  it('change at once, tell about it and survive a restart', () => {
    const repository = create();
    const store = new SettingsStore(repository);
    const heard = jest.fn();
    store.subscribe(heard);
    store.set('appearance.accent', 'pink');
    store.setFlag('modules.restTimer', true);
    expect(store.get('appearance.accent')).toBe('pink');
    expect(heard).toHaveBeenCalledTimes(2);
    const restarted = new SettingsStore(repository);
    expect(restarted.get('appearance.accent')).toBe('pink');
    expect(restarted.getFlag('modules.restTimer')).toBe(true);
  });

  it('can be set back to the default', () => {
    const store = new SettingsStore(create());
    store.set('haptics.setSaved', false);
    store.set('haptics.setSaved', true);
    expect(store.get('haptics.setSaved')).toBe(true);
  });

  it('ignore a switch that is not a switch', () => {
    const repository = create();
    repository.write('modules.restTimer', 'yes');
    expect(new SettingsStore(repository).getFlag('modules.restTimer')).toBeUndefined();
  });

  it('do not listen after closing', () => {
    const repository = create();
    const store = new SettingsStore(repository);
    store.close();
    repository.write('appearance.accent', 'pink');
    expect(store.get('appearance.accent')).toBe('blue');
  });
});

describe('settings in SQLite', () => {
  it('have the same id on every phone and wait to be sent', () => {
    const { repository, db } = setUp();
    new SettingsStore(repository).set('appearance.accent', 'pink');
    expect(db.select().from(outbox).all()).toMatchObject([
      {
        id: naturalId(userId, 'settings', 'appearance.accent'),
        payload: { created_at: 1_000, key: 'appearance.accent', value: 'pink' },
      },
    ]);
  });

  it('remember when they were first set', () => {
    const { repository, db, local } = setUp();
    repository.write('appearance.accent', 'pink');
    const later = { now: () => new Date(9_000) };
    createSqliteSettingsRepository({ local, userId, clock: later }).write(
      'appearance.accent',
      'red',
    );
    expect(db.select().from(outbox).all()).toMatchObject([
      { payload: { created_at: 1_000, value: 'red' } },
    ]);
  });

  it('are not sent again when nothing changed', () => {
    const { repository, db } = setUp();
    const store = new SettingsStore(repository);
    store.set('appearance.accent', 'pink');
    const before = db.select().from(outbox).all();
    store.set('appearance.accent', 'pink');
    expect(db.select().from(outbox).all()).toEqual(before);
  });

  it('follow a change that came from the server, even a strange one', () => {
    const { repository, local } = setUp();
    const store = new SettingsStore(repository);
    const id = naturalId(userId, 'settings', 'appearance.accent');
    local.save('settings', id, { created_at: 1, key: 'appearance.accent', value: 'red' });
    expect(store.get('appearance.accent')).toBe('red');
    local.save('settings', id, { created_at: 1, key: 'appearance.accent', value: ['gold'] });
    expect(store.get('appearance.accent')).toBe('blue');
    local.save('settings', id, { created_at: 1, key: 'appearance.accent', value: 'red' });
    local.remove('settings', id);
    expect(store.get('appearance.accent')).toBe('blue');
  });
});

describe('the profile reader', () => {
  it('knows the language once the profile arrives', () => {
    const { local } = setUp();
    const reader = createSqliteProfileReader(local);
    const heard = jest.fn();
    reader.subscribe(heard);
    expect(reader.locale()).toBeNull();
    local.save('settings', 'other', { created_at: 1, key: 'k', value: 1 });
    expect(heard).not.toHaveBeenCalled();
    local.save('profile', userId, {
      created_at: 1,
      display_name: '',
      weight_unit: 'kg',
      distance_unit: 'km',
      locale: 'en',
      onboarding_step: '',
    });
    expect(reader.locale()).toBe('en');
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

// The domain may not import the design system, so this is the place that keeps them together.
it('the accents of the settings are those of the design system', () => {
  const accepted = ACCENT_NAMES.filter((name) => SETTINGS['appearance.accent'].accepts(name));
  expect(accepted).toEqual([...ACCENT_NAMES]);
  expect(accepted).toContain(SETTINGS['appearance.accent'].default);
});
