import type { Payload, TableName } from '@forma/api';

import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { findRow, payloadOf } from '@/platform/db/rows';
import { plans } from '@/platform/db/schema/plan';
import { outbox } from '@/platform/db/schema/sync';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';

import type { SyncStore } from '../application/ports';
import { runCycle } from '../application/syncCycle';
import { createSqliteSyncStore, type SyncStoreHooks } from '../infrastructure/sqliteSyncStore';
import { connect, FakeServer } from './fakeServer';

export const plan = (name: string): Payload<'plans'> => ({
  created_at: 1,
  name,
  source: 'own',
  status: 'active',
});

/** A phone with a real database, talking to the fake server. */
export function createDevice(
  server: FakeServer,
  hooks: (local: LocalDatabase) => SyncStoreHooks = () => ({}),
) {
  const phone = createLocalDatabase(server.now);
  const { local, db } = phone;
  const connection = connect(server);
  const store = createSqliteSyncStore(local, hooks(local));
  let isStopped = false;

  const syncWith = (used: SyncStore) =>
    runCycle({
      store: used,
      gateway: connection.gateway,
      breathe: () => Promise.resolve(),
      isStopped: () => isStopped,
    });

  return {
    ...phone,
    ...connectionControls(connection),
    store,
    syncWith,
    sync: () => syncWith(store),
    stop: () => {
      isStopped = true;
    },
    savePlan: (id: string, name: string) => local.save('plans', id, plan(name)),
    planName: (id: string) => {
      const row = findRow(db, { table: 'plans', id });
      return row && row.deleted_at === null ? Reflect.get(row, 'name') : undefined;
    },
    entries: () => db.select().from(outbox).all(),
    content: (): Record<string, unknown> => {
      const live = db
        .select()
        .from(plans)
        .all()
        .filter(({ deleted_at }) => deleted_at === null);
      const table: TableName = 'plans';
      const pairs = live.map((row) => [`${table}/${row.id}`, payloadOf(table, row)] as const);
      return Object.fromEntries([...pairs].sort(([a], [b]) => (a < b ? -1 : 1)));
    },
  };
}

const connectionControls = (connection: ReturnType<typeof connect>) => ({
  connection,
  faults: connection.faults,
});

export type Device = ReturnType<typeof createDevice>;

/** One account on two phones. */
export function setUp() {
  const server = new FakeServer();
  server.now = 1_000;
  return { server, phone: createDevice(server), tablet: createDevice(server) };
}

export const setClocks = (server: FakeServer, now: number, devices: readonly Device[]) => {
  server.now = now;
  devices.forEach((device) => device.setTime(now));
};
