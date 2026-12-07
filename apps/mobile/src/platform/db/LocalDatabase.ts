import type { Payload, TableName } from '@forma/api';
import { eq } from 'drizzle-orm';

import type { Clock } from '@/core/application/Clock';

import type { Database } from './Database';
import { enqueue, findRow, tableOf, writeRow, type AnyPayload, type RecordRef } from './rows';

type Listener = (tables: ReadonlySet<TableName>) => void;

/**
 * The only way to change synchronized data: the row and its outbox entry are written together
 * or not at all.
 */
export class LocalDatabase {
  private readonly listeners = new Set<Listener>();
  private touched: Set<TableName> | null = null;

  constructor(
    readonly db: Database,
    private readonly clock: Clock,
  ) {}

  /** A nested call joins the outer transaction. Listeners hear about it after the commit. */
  transaction<Value>(work: () => Value): Value {
    if (this.touched) return work();
    const touched = new Set<TableName>();
    this.touched = touched;
    let value: Value;
    try {
      value = this.db.transaction(work);
    } finally {
      this.touched = null;
    }
    if (touched.size > 0) this.listeners.forEach((listener) => listener(touched));
    return value;
  }

  save<Table extends TableName>(table: Table, id: string, payload: Payload<Table>): void {
    this.write({ table, id }, payload);
  }

  /**
   * Columns that every phone works out for itself from other rows, such as the totals of a
   * workout. No outbox entry and no new `updated_at`: a figure computed here must never win over
   * an edit from another phone, and the server gets the row with its next real change.
   */
  derive<Table extends TableName>(table: Table, id: string, fields: Partial<Payload<Table>>): void {
    this.transaction(() => {
      const target = tableOf(table);
      this.db.update(target).set(fields).where(eq(target.id, id)).run();
      this.touch(table);
    });
  }

  remove(table: TableName, id: string): void {
    this.transaction(() => {
      const row = findRow(this.db, { table, id });
      if (!row || row.deleted_at !== null) return;
      const at = this.nextTime(row.updated_at);
      const removed = { ...row, updated_at: at, deleted_at: at };
      writeRow(this.db, { table, id }, { ...stamp(removed), payload: { ...row } });
      enqueue(this.db, { table, id }, removed);
      this.touch(table);
    });
  }

  /** Call inside a transaction after writing a row by other means (the pull). */
  touch(table: TableName): void {
    this.touched?.add(table);
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  private write(ref: RecordRef, payload: AnyPayload): void {
    this.transaction(() => {
      const previous = findRow(this.db, ref);
      const updated_at = this.nextTime(previous?.updated_at ?? 0);
      const version = previous?.version ?? 0;
      writeRow(this.db, ref, { payload, updated_at, deleted_at: null, version });
      const row = findRow(this.db, ref);
      if (row) enqueue(this.db, ref, row);
      this.touch(ref.table);
    });
  }

  /** A clock moved back must not make a person's own edit older than the previous one. */
  private nextTime(previous: number): number {
    return Math.max(this.clock.now().getTime(), previous + 1);
  }
}

const stamp = (row: { updated_at: number; deleted_at: number; version: number }) => ({
  updated_at: row.updated_at,
  deleted_at: row.deleted_at,
  version: row.version,
});
