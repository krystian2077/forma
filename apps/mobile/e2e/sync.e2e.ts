import { createApi } from '@forma/api';

import { ok } from '@/core/domain/Result';
import {
  AuthSession,
  createApiAccountGateway,
  createAuthorizedFetch,
  createSignIn,
} from '@/features/account';
import { createFakeStore } from '@/features/account/testing/fakes';
import { createApiSyncGateway, createSqliteSyncStore } from '@/features/sync';
import { runCycle } from '@/features/sync/application/syncCycle';
import { findRow } from '@/platform/db/rows';
import { outbox, TABLE_ORDER } from '@/platform/db/schema/sync';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';

import { nodeFetch } from './nodeFetch';
import { SAMPLES, idOf, uuid } from './samples';

// Started by backend/scripts/e2e.py, which also plays Apple.
const API = process.env['FORMA_E2E_API'] ?? '';
const APPLE = process.env['FORMA_E2E_APPLE'] ?? '';

// The native modules behind these exist only on a phone.
jest.mock('expo-sqlite/kv-store', () => ({ Storage: {} }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-crypto', () => ({}));
jest.mock('@react-native-community/netinfo', () => ({}));

const control = (action: string) =>
  nodeFetch(new Request(`${APPLE}/control/${action}`)).then((response) =>
    expect(response.status).toBe(200),
  );

const fakeApple = {
  async request() {
    const nonce = uuid();
    const identityToken = await nodeFetch(new Request(`${APPLE}/identity?nonce=${nonce}`)).then(
      (r) => r.text(),
    );
    return ok({ identityToken, authorizationCode: 'code', nonce, fullName: 'Ada' });
  },
};

async function createPhone() {
  const phone = createLocalDatabase(Date.now());
  const anonymous = createApi({ baseUrl: API, accessToken: () => undefined, fetch: nodeFetch });
  const gateway = createApiAccountGateway(anonymous);
  const { store: sessionStore, saved } = createFakeStore();
  const session = new AuthSession(sessionStore, gateway);
  const result = await createSignIn({ apple: fakeApple, gateway })();
  if (!result.ok) throw new Error(`Sign-in failed: ${result.error}`);
  session.start(result.value);
  const { userId } = result.value.account;
  let isOnline = true;
  const send = (request: Request) =>
    isOnline ? nodeFetch(request) : Promise.reject(new TypeError('Airplane mode'));
  const api = createApi({
    baseUrl: API,
    accessToken: () => session.accessToken(userId),
    fetch: createAuthorizedFetch(session, userId, send),
  });
  const sync = () =>
    runCycle({
      store: createSqliteSyncStore(phone.local),
      gateway: createApiSyncGateway(api),
      breathe: () => Promise.resolve(),
      isStopped: () => false,
    });
  const setOnline = (next: boolean) => {
    isOnline = next;
  };
  const rowOf = (table: (typeof TABLE_ORDER)[number], id: string) =>
    findRow(phone.db, { table, id });
  const entries = () => phone.db.select().from(outbox).all();
  return { ...phone, session, saved, userId, sync, setOnline, rowOf, entries };
}

type Phone = Awaited<ReturnType<typeof createPhone>>;

const saveSamples = ({ local, userId }: Phone) =>
  TABLE_ORDER.forEach((table) => local.save(table, idOf(table, userId), SAMPLES[table]));

describe('the phone and the live server', () => {
  it('exchange a record of every table', async () => {
    const [phone, tablet] = [await createPhone(), await createPhone()];
    expect(tablet.userId).toBe(phone.userId);
    saveSamples(phone);

    phone.setOnline(false);
    expect(await phone.sync()).toBe('Offline');
    expect(phone.entries()).toHaveLength(TABLE_ORDER.length);

    phone.setOnline(true);
    expect(await phone.sync()).toBe('Done');
    expect(phone.entries().map(({ table, parked }) => [table, parked])).toEqual([]);

    expect(await tablet.sync()).toBe('Done');
    for (const table of TABLE_ORDER) {
      const id = idOf(table, phone.userId);
      expect(tablet.rowOf(table, id)).toEqual(phone.rowOf(table, id));
    }
  });

  it('agree on the newer of two edits and on a removal', async () => {
    const [phone, tablet] = [await createPhone(), await createPhone()];
    await phone.sync();
    await tablet.sync();
    const id = idOf('plans', phone.userId);
    phone.local.save('plans', id, { ...SAMPLES.plans, name: 'Older' });
    tablet.setTime(Date.now());
    tablet.local.save('plans', id, { ...SAMPLES.plans, name: 'Newer' });
    await tablet.sync();
    expect(await phone.sync()).toBe('Done');
    expect(phone.rowOf('plans', id)).toMatchObject({ name: 'Newer' });
    phone.setTime(Date.now());
    phone.local.remove('reminders', idOf('reminders', phone.userId));
    await phone.sync();
    await tablet.sync();
    expect(tablet.rowOf('reminders', idOf('reminders', phone.userId))?.deleted_at).not.toBeNull();
  });

  it('renew an access token the server no longer takes', async () => {
    const phone = await createPhone();
    const before = phone.saved()?.tokens;
    phone.session.start({
      account: { userId: phone.userId, displayName: '', isNew: false },
      tokens: { access: 'expired', refresh: before?.refresh ?? '' },
    });
    expect(await phone.sync()).toBe('Done');
    expect(phone.saved()?.tokens?.refresh).not.toBe(before?.refresh);
  });

  it('end the session everywhere it was revoked, without losing data', async () => {
    const phone = await createPhone();
    const tokens = phone.saved()?.tokens;
    await phone.session.end();
    phone.session.start({
      account: { userId: phone.userId, displayName: '', isNew: false },
      tokens: tokens ?? { access: '', refresh: '' },
    });
    saveSamples(phone);
    expect(await phone.sync()).toBe('SignedOut');
    expect(phone.saved()).toMatchObject({ userId: phone.userId, tokens: null });
    expect(phone.entries()).toHaveLength(TABLE_ORDER.length);
  });

  it('refuse nothing but the one change that is wrong', async () => {
    const phone = await createPhone();
    const good = uuid();
    phone.local.save('plans', 'not-a-uuid', SAMPLES.plans);
    phone.local.save('plans', good, SAMPLES.plans);
    phone.local.save('settings', uuid(), { ...SAMPLES.settings, key: 'wrong.id' });
    expect(await phone.sync()).toBe('Done');
    expect(phone.entries().map(({ table, parked }) => [table, parked])).toEqual([
      ['plans', 'unreadable'],
      ['settings', 'invalid_id'],
    ]);
  });

  it('recover after the server came back from an old backup', async () => {
    const phone = await createPhone();
    await phone.sync();
    const id = idOf('sets', phone.userId);
    expect(phone.rowOf('sets', id)).toBeDefined();
    await control('restore-empty');
    expect(await phone.sync()).toBe('Done');
    expect(phone.entries()).toEqual([]);
    const tablet = await createPhone();
    expect(await tablet.sync()).toBe('Done');
    for (const table of TABLE_ORDER) {
      const row = phone.rowOf(table, idOf(table, phone.userId));
      if (row?.deleted_at === null) expect(tablet.rowOf(table, row.id)).toEqual(row);
    }
    expect(tablet.rowOf('sets', id)).toBeDefined();
  });
});
