import type { TableName } from '@forma/api';
import { sql } from 'drizzle-orm';
import {
  check,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

import { flag, json } from '../columns';

/** Parents before children: the order in which changes are sent. */
export const TABLE_ORDER = [
  'profile',
  'settings',
  'screen_layouts',
  'exercises',
  'user_exercise_prefs',
  'plans',
  'plan_days',
  'plan_items',
  'proposals',
  'sessions',
  'session_exercises',
  'sets',
  'records',
  'badges',
  'body_measurements',
  'supplements',
  'supplement_logs',
  'recipes',
  'reminders',
] as const satisfies readonly TableName[];

/**
 * The tables whose records the server refuses without a living parent (`missing_parent`).
 * The same list as `parent=` in backend/apps/training/tables.py.
 */
export const PARENTS: Partial<Record<TableName, { column: string; table: TableName }>> = {
  plan_days: { column: 'plan_id', table: 'plans' },
  plan_items: { column: 'plan_day_id', table: 'plan_days' },
  session_exercises: { column: 'session_id', table: 'sessions' },
  sets: { column: 'session_exercise_id', table: 'session_exercises' },
  supplement_logs: { column: 'supplement_id', table: 'supplements' },
};

const knownTables = sql.raw(TABLE_ORDER.map((name) => `'${name}'`).join(', '));

/** One entry per record. Replacing it assigns a new `seq`, which AUTOINCREMENT never reuses. */
export const outbox = sqliteTable(
  'sync_outbox',
  {
    seq: integer().primaryKey({ autoIncrement: true }),
    table: text('table_name').$type<TableName>().notNull(),
    id: text().notNull(),
    op: text().$type<'upsert' | 'delete'>().notNull(),
    payload: json().$type<Record<string, unknown>>(),
    updated_at: integer().notNull(),
    parked: text(),
    /** How many times a change refused for a missing parent was sent again. */
    attempts: integer().notNull().default(0),
  },
  (table) => [
    uniqueIndex('sync_outbox_by_record').on(table.table, table.id),
    check('sync_outbox_known_table', sql`table_name IN (${knownTables})`),
    check(
      'sync_outbox_no_health_data',
      sql`table_name <> 'body_measurements' OR op = 'delete' OR json_extract(payload, '$.source') IS 'manual'`,
    ),
  ],
);

export const syncState = sqliteTable('sync_state', {
  id: integer().primaryKey(),
  cursor: text(),
  sweeping: flag().notNull().default(false),
});

/** Records seen during a full pull; what is missing here gets swept afterwards. */
export const syncSeen = sqliteTable(
  'sync_seen',
  { table: text('table_name').notNull(), id: text().notNull() },
  (table) => [primaryKey({ columns: [table.table, table.id] })],
);
