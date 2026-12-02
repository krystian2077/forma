import type { Payload, TableName } from '@forma/api';
import { isNull } from 'drizzle-orm';

import type { LocalDatabase } from './LocalDatabase';
import { findRow, isStorable, payloadOf, tableOf, type AnyPayload } from './rows';
import { syncedTables } from './syncedTables';

const FORMAT = 'forma-backup';
const VERSION = 1;

/**
 * What a copy brings back. The profile, settings and layouts belong to the account they were made
 * in; records and badges are worked out again from the sets.
 */
const RESTORED = (Object.keys(syncedTables) as TableName[]).filter(
  (name) =>
    !['profile', 'settings', 'screen_layouts', 'records', 'badges', 'user_exercise_prefs'].includes(
      name,
    ),
);

/** Twenty years of training fit in far less; a bigger file is no copy of Forma. */
export const LARGEST_BACKUP = 50_000_000;
const ID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;

type Row = AnyPayload & { readonly id: string };

export interface Backup {
  readonly createdAt: number;
  readonly tables: Readonly<Partial<Record<TableName, readonly Row[]>>>;
}

/** Everything of the person, without what was removed, as one file they keep where they like. */
export function backupOf(local: LocalDatabase, now: number): string {
  const all = (name: TableName): Row[] => {
    const table = tableOf(name);
    const rows = local.db.select().from(table).where(isNull(table.deleted_at)).all();
    // Apple Health stays on the phone, also out of a file that may land in iCloud (rule 7).
    const own =
      name === 'body_measurements'
        ? rows.filter((row) => Reflect.get(row, 'source') === 'manual')
        : rows;
    return own.map((row) => ({ id: row.id, ...payloadOf(name, row) }));
  };
  const tables: Partial<Record<TableName, Row[]>> = Object.fromEntries(
    (Object.keys(syncedTables) as TableName[]).map((name) => [name, all(name)]),
  );
  // A workout still running would come back as running: it belongs to the phone it is on.
  const running = new Set(
    (tables.sessions ?? []).filter(({ status }) => status === 'active').map(({ id }) => id),
  );
  tables.sessions = (tables.sessions ?? []).filter(({ id }) => !running.has(id));
  tables.session_exercises = (tables.session_exercises ?? []).filter(
    ({ session_id }) => !running.has(String(session_id)),
  );
  const exercises = new Set(tables.session_exercises.map(({ id }) => id));
  tables.sets = (tables.sets ?? []).filter(({ session_exercise_id }) =>
    exercises.has(String(session_exercise_id)),
  );
  return JSON.stringify({ format: FORMAT, version: VERSION, createdAt: now, tables });
}

const isRow = (value: unknown): value is Row =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Row).id === 'string' &&
  ID.test((value as Row).id);

/** Null for a file that is no copy of Forma, or one of a newer version. */
export function parseBackup(text: string): Backup | null {
  if (text.length > LARGEST_BACKUP) return null;
  try {
    const data = JSON.parse(text) as Record<string, unknown>;
    const { format, version, createdAt, tables } = data;
    if (format !== FORMAT || version !== VERSION || typeof createdAt !== 'number') return null;
    if (typeof tables !== 'object' || tables === null) return null;
    const known = Object.entries(tables).filter(
      ([name, rows]) => Object.hasOwn(syncedTables, name) && Array.isArray(rows),
    );
    return {
      createdAt,
      tables: Object.fromEntries(
        known.map(([name, rows]) => [name, (rows as unknown[]).filter(isRow)]),
      ),
    };
  } catch {
    return null;
  }
}

export interface Restored {
  readonly sessions: number;
  readonly rows: number;
}

/** A plan from the copy next to the one in use waits in the archive. */
function planOf(local: LocalDatabase, payload: AnyPayload): AnyPayload {
  const plans = tableOf('plans');
  const inUse = local.db.select().from(plans).where(isNull(plans.deleted_at)).all();
  const hasOwn = inUse.some((row) => Reflect.get(row, 'status') === 'active');
  return hasOwn && payload['status'] === 'active' ? { ...payload, status: 'archived' } : payload;
}

/**
 * Adds what the phone does not have; what it has stays as it is, so restoring twice changes
 * nothing. Every added row goes to the server like any other change.
 */
/** A running workout belongs to its phone; Apple Health never travels; what cannot be stored, waits. */
const isWelcome = (name: TableName, given: AnyPayload): boolean =>
  isStorable(name, given) &&
  !(name === 'sessions' && given['status'] === 'active') &&
  !(name === 'body_measurements' && given['source'] !== 'manual');

export function restore(local: LocalDatabase, { tables }: Backup): Restored {
  let rows = 0;
  let sessions = 0;
  local.transaction(() => {
    for (const name of RESTORED) {
      for (const { id, ...given } of tables[name] ?? []) {
        if (findRow(local.db, { table: name, id }) || !isWelcome(name, given)) continue;
        const payload = name === 'plans' ? planOf(local, given) : given;
        local.save(name, id, payload as Payload<typeof name>);
        rows += 1;
        if (name === 'sessions') sessions += 1;
      }
    }
  });
  return { sessions, rows };
}
