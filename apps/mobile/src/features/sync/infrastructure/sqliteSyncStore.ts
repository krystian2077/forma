import type { TableName } from '@forma/api';
import { and, asc, eq, getTableName, isNull, sql, type SQL } from 'drizzle-orm';

import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import {
  enqueue,
  findRow,
  isStorable,
  tableOf,
  writeRow,
  type RecordRef,
} from '@/platform/db/rows';
import { outbox, syncSeen, syncState, TABLE_ORDER } from '@/platform/db/schema/sync';
import { syncedTables } from '@/platform/db/syncedTables';

import type { IncomingRecord, Settlement, SyncStore } from '../application/ports';

const STATE_ID = 1;
const FRESH = { cursor: null, sweeping: false };

const rank = sql`CASE ${outbox.table} ${sql.join(
  TABLE_ORDER.map((name, index) => sql`WHEN ${name} THEN ${index}`),
  sql` `,
)} END`;

/** Measurements from Apple Health share a table with the synchronized ones. */
const isShared = (table: TableName): SQL =>
  table === 'body_measurements' ? sql`source = 'manual'` : sql`1`;

class SqliteSyncStore implements SyncStore {
  constructor(private readonly local: LocalDatabase) {}

  private get db() {
    return this.local.db;
  }

  outgoing(limit: number) {
    return this.db
      .select()
      .from(outbox)
      .where(isNull(outbox.parked))
      .orderBy(asc(rank), asc(outbox.seq))
      .limit(limit)
      .all()
      .map(({ updated_at: updatedAt, parked, ...entry }) => ({ ...entry, updatedAt }));
  }

  settle(settlements: readonly Settlement[]): void {
    this.local.transaction(() => {
      for (const settlement of settlements) {
        const isEntry = eq(outbox.seq, settlement.seq);
        if (settlement.kind === 'drop') this.db.delete(outbox).where(isEntry).run();
        else this.db.update(outbox).set({ parked: settlement.reason }).where(isEntry).run();
      }
    });
  }

  cursor(): string | null {
    return this.state().cursor;
  }

  apply(records: readonly IncomingRecord[]): void {
    this.local.transaction(() => {
      const { sweeping } = this.state();
      for (const record of records) {
        if (sweeping) this.see(record);
        this.applyOne(record);
      }
    });
  }

  moveCursor(cursor: string | null): void {
    this.change({ cursor });
  }

  requeueEverything(): void {
    this.local.transaction(() => {
      for (const table of TABLE_ORDER) {
        const rows = this.db.select().from(tableOf(table)).where(isShared(table)).all();
        for (const row of rows) enqueue(this.db, { table, id: row.id }, row);
      }
      this.change(FRESH);
    });
  }

  startOver(): void {
    this.local.transaction(() => {
      this.db.delete(syncSeen).run();
      this.change({ cursor: null, sweeping: true });
    });
  }

  finishPull(): void {
    if (!this.state().sweeping) return;
    this.local.transaction(() => {
      TABLE_ORDER.forEach((table) => this.sweep(table));
      this.db.delete(syncSeen).run();
      this.change({ sweeping: false });
    });
  }

  private applyOne(record: IncomingRecord): void {
    const { table, id, payload, version, updatedAt, deletedAt } = record;
    const isEntry = and(eq(outbox.table, table), eq(outbox.id, id));
    const entry = this.db.select().from(outbox).where(isEntry).get();
    // Equal goes to the phone: the push that follows wins the tie on the server as well.
    if (entry && entry.updated_at >= updatedAt) return;
    const content = payload ?? this.contentOf(record);
    if (content && !isStorable(table, content)) return;
    if (entry) this.db.delete(outbox).where(isEntry).run();
    // A deletion of something this phone never had.
    if (!content) return;
    const stamps = { updated_at: updatedAt, deleted_at: deletedAt, version };
    writeRow(this.db, { table, id }, { payload: content, ...stamps });
    this.local.touch(table);
  }

  private contentOf(ref: RecordRef): Readonly<Record<string, unknown>> | null {
    const row = Object.hasOwn(syncedTables, ref.table) ? findRow(this.db, ref) : undefined;
    return row ? { ...row } : null;
  }

  private see({ table, id }: RecordRef): void {
    this.db.insert(syncSeen).values({ table, id }).onConflictDoNothing().run();
  }

  private sweep(table: TableName): void {
    const target = tableOf(table);
    const name = getTableName(target);
    const isGone = sql`
      ${isShared(table)}
      AND id NOT IN (SELECT id FROM ${syncSeen} WHERE table_name = ${name})
      AND id NOT IN (SELECT id FROM ${outbox} WHERE table_name = ${name})`;
    const gone = this.db.select({ id: target.id }).from(target).where(isGone).all();
    if (gone.length === 0) return;
    this.db.delete(target).where(isGone).run();
    this.local.touch(table);
  }

  private state() {
    return this.db.select().from(syncState).where(eq(syncState.id, STATE_ID)).get() ?? FRESH;
  }

  private change(state: { cursor?: string | null; sweeping?: boolean }): void {
    this.db
      .insert(syncState)
      .values({ id: STATE_ID, ...FRESH, ...state })
      .onConflictDoUpdate({ target: syncState.id, set: state })
      .run();
  }
}

export const createSqliteSyncStore = (local: LocalDatabase): SyncStore =>
  new SqliteSyncStore(local);
