import type { TableName } from '@forma/api';
import {
  and,
  asc,
  count,
  eq,
  getTableName,
  isNotNull,
  isNull,
  lt,
  sql,
  type SQL,
} from 'drizzle-orm';

import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import {
  enqueue,
  findRow,
  isStorable,
  tableOf,
  writeRow,
  type AnyPayload,
  type RecordRef,
} from '@/platform/db/rows';
import { outbox, PARENTS, syncSeen, syncState, TABLE_ORDER } from '@/platform/db/schema/sync';
import { endToKeep } from '@/platform/db/sessionEnd';
import { syncedTables } from '@/platform/db/syncedTables';

import type { IncomingRecord, Settlement, SyncStore } from '../application/ports';

const STATE_ID = 1;
const FRESH = { cursor: null, sweeping: false };
const MISSING_PARENT = 'missing_parent';
/** After that many tries a change waiting for its parent stays parked: something else is wrong. */
export const MAX_ATTEMPTS = 5;

export interface SyncStoreHooks {
  /** Inside the transaction of a page: work out what other phones' records change here. */
  readonly onApplied?: (records: readonly RecordRef[]) => void;
}

const rank = sql`CASE ${outbox.table} ${sql.join(
  TABLE_ORDER.map((name, index) => sql`WHEN ${name} THEN ${index}`),
  sql` `,
)} END`;

/** Measurements from Apple Health share a table with the synchronized ones. */
const isShared = (table: TableName): SQL =>
  table === 'body_measurements' ? sql`source = 'manual'` : sql`1`;

class SqliteSyncStore implements SyncStore {
  /** Within one page or settlement: false skips the search for waiting children. */
  private isAnyoneWaiting = false;

  constructor(
    private readonly local: LocalDatabase,
    private readonly hooks: SyncStoreHooks,
  ) {}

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
      .map(({ updated_at: updatedAt, parked, attempts, ...entry }) => ({ ...entry, updatedAt }));
  }

  settle(settlements: readonly Settlement[]): void {
    this.local.transaction(() => {
      const accepted: RecordRef[] = [];
      this.isAnyoneWaiting = this.hasWaiting();
      for (const settlement of settlements) {
        const isEntry = eq(outbox.seq, settlement.seq);
        if (settlement.kind === 'park') {
          this.db.update(outbox).set({ parked: settlement.reason }).where(isEntry).run();
          continue;
        }
        const entry = this.db.select().from(outbox).where(isEntry).get();
        if (entry && entry.op === 'upsert') accepted.push(entry);
        this.db.delete(outbox).where(isEntry).run();
      }
      accepted.forEach((parent) => this.retryChildrenOf(parent));
    });
  }

  cursor(): string | null {
    return this.state().cursor;
  }

  apply(records: readonly IncomingRecord[]): void {
    this.local.transaction(() => {
      const { sweeping } = this.state();
      this.isAnyoneWaiting = this.hasWaiting();
      for (const record of records) {
        if (sweeping) this.see(record);
        this.applyOne(record);
      }
      this.hooks.onApplied?.(records);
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

  private hasWaiting(): boolean {
    const waiting = and(eq(outbox.parked, MISSING_PARENT), lt(outbox.attempts, MAX_ATTEMPTS));
    return (
      this.db.select({ seq: outbox.seq }).from(outbox).where(waiting).limit(1).get() !== undefined
    );
  }

  stuck(): number {
    const waiting = and(eq(outbox.parked, MISSING_PARENT), lt(outbox.attempts, MAX_ATTEMPTS));
    const parked = and(isNotNull(outbox.parked), sql`NOT (${waiting})`);
    return this.db.select({ n: count() }).from(outbox).where(parked).get()?.n ?? 0;
  }

  private applyOne(record: IncomingRecord): void {
    const { table, id, payload, updatedAt } = record;
    const isEntry = and(eq(outbox.table, table), eq(outbox.id, id));
    const entry = this.db.select().from(outbox).where(isEntry).get();
    // Equal goes to the phone: the push that follows wins the tie on the server as well.
    if (entry && entry.updated_at >= updatedAt) return;
    const content = payload ?? this.contentOf(record);
    if (content && !isStorable(table, content)) return;
    const isTold = content ? this.write(record, content) : false;
    // A deletion of something this phone never had, or a change the server already has.
    if (entry && !isTold) this.db.delete(outbox).where(isEntry).run();
  }

  /** True when this phone had to tell the server again what it overruled (an ended workout). */
  private write(record: IncomingRecord, content: AnyPayload): boolean {
    const { table, id, version, updatedAt, deletedAt } = record;
    const ref = { table, id };
    const end = deletedAt === null ? endToKeep(table, findRow(this.db, ref), content) : null;
    const stamps = { updated_at: updatedAt, deleted_at: deletedAt, version };
    writeRow(this.db, ref, { payload: end ? { ...content, ...end } : content, ...stamps });
    const row = end ? findRow(this.db, ref) : undefined;
    if (row) enqueue(this.db, ref, row);
    if (deletedAt === null) this.retryChildrenOf(ref);
    this.local.touch(table);
    return row !== undefined;
  }

  /** The parent now lives on the server: its children refused for missing it may go again. */
  private retryChildrenOf(parent: RecordRef): void {
    if (!this.isAnyoneWaiting) return;
    for (const [child, link] of Object.entries(PARENTS)) {
      if (link.table !== parent.table) continue;
      this.db
        .update(outbox)
        .set({ parked: null, attempts: sql`${outbox.attempts} + 1` })
        .where(
          and(
            eq(outbox.table, child as TableName),
            eq(outbox.parked, MISSING_PARENT),
            lt(outbox.attempts, MAX_ATTEMPTS),
            sql`json_extract(${outbox.payload}, ${`$.${link.column}`}) = ${parent.id}`,
          ),
        )
        .run();
    }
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

export const createSqliteSyncStore = (
  local: LocalDatabase,
  hooks: SyncStoreHooks = {},
): SyncStore => new SqliteSyncStore(local, hooks);
