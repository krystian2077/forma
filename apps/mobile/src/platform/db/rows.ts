import type { TableName } from '@forma/api';
import { and, eq, getTableColumns } from 'drizzle-orm';
import { sqliteTable } from 'drizzle-orm/sqlite-core';

import { synced } from './columns';
import type { Database } from './Database';
import { outbox } from './schema/sync';
import { syncedTables } from './syncedTables';

export const shape = sqliteTable('shape', synced());

/** What every synchronized table has in common. */
export type SyncedTable = typeof shape;
export type SyncedRow = typeof shape.$inferSelect;
export type AnyPayload = Readonly<Record<string, unknown>>;

export interface RecordRef {
  readonly table: TableName;
  readonly id: string;
}

export interface Versioned {
  readonly updated_at: number;
  readonly deleted_at: number | null;
  readonly version: number;
}

const OWN_COLUMNS = new Set(['id', 'updated_at', 'deleted_at', 'version']);

export const tableOf = (name: TableName): SyncedTable =>
  syncedTables[name] as unknown as SyncedTable;

const payloadColumns = (name: TableName): string[] =>
  Object.keys(getTableColumns(syncedTables[name])).filter((column) => !OWN_COLUMNS.has(column));

/** A newer server may send a table or leave out a field that this version of the app needs. */
export const isStorable = (name: TableName, payload: AnyPayload): boolean => {
  if (!Object.hasOwn(syncedTables, name)) return false;
  const columns = Object.entries(getTableColumns(tableOf(name)));
  return columns.every(
    ([field, column]) => OWN_COLUMNS.has(field) || !column.notNull || payload[field] != null,
  );
};

/** Exactly the fields the API knows for that table. */
export const payloadOf = (name: TableName, row: SyncedRow): AnyPayload =>
  Object.fromEntries(payloadColumns(name).map((column) => [column, Reflect.get(row, column)]));

export const findRow = (db: Database, { table, id }: RecordRef): SyncedRow | undefined => {
  const target = tableOf(table);
  return db.select().from(target).where(eq(target.id, id)).get();
};

/** A field missing from the payload becomes NULL: the payload is always the whole record. */
export function writeRow(
  db: Database,
  { table, id }: RecordRef,
  { payload, ...versioned }: Versioned & { readonly payload: AnyPayload },
): void {
  const fields = Object.fromEntries(
    payloadColumns(table).map((column) => [column, payload[column] ?? null]),
  ) as { created_at: number };
  const row = { ...fields, ...versioned };
  const target = tableOf(table);
  db.insert(target)
    .values({ id, ...row })
    .onConflictDoUpdate({ target: target.id, set: row })
    .run();
}

/** Replaces the previous entry of the record, which also takes it back from the parked ones. */
export function enqueue(db: Database, { table, id }: RecordRef, row: SyncedRow): void {
  db.delete(outbox)
    .where(and(eq(outbox.table, table), eq(outbox.id, id)))
    .run();
  const change =
    row.deleted_at === null
      ? { op: 'upsert' as const, payload: payloadOf(table, row) }
      : { op: 'delete' as const, payload: null };
  db.insert(outbox)
    .values({ table, id, ...change, updated_at: row.updated_at })
    .run();
}
