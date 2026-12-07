import { err, ok } from '@/core/domain/Result';
import { PARENTS } from '@/platform/db/schema/sync';
import { endOf, endsRunning, endToKeep } from '@/platform/db/sessionEnd';

import type {
  IncomingRecord,
  OutgoingChange,
  Page,
  PullError,
  PushError,
  Settlement,
  SyncGateway,
} from '../application/ports';

interface Stored extends IncomingRecord {
  readonly seq: number;
}

const keyOf = ({ table, id }: { table: string; id: string }) => `${table}/${id}`;

/** The rules of docs/design/001 in memory, for one account. */
export class FakeServer {
  now = 0;
  pageSize = 500;
  private seq = 0;
  private purged = 0;
  private epoch = 1;
  private rows = new Map<string, Stored>();
  readonly refusedIds = new Set<string>();
  readonly unreadableIds = new Set<string>();
  readonly batches: string[][] = [];

  receive(changes: readonly OutgoingChange[]): Settlement[] {
    return changes.map((change) => {
      if (this.refusedIds.has(change.id))
        return { seq: change.seq, kind: 'park', reason: 'invalid_payload' };
      if (this.isOrphan(change)) return { seq: change.seq, kind: 'park', reason: 'missing_parent' };
      this.store(change);
      return { seq: change.seq, kind: 'drop' };
    });
  }

  page(cursor: string | null): Page | PullError {
    const start = cursor?.split('.').map(Number);
    const problem = start && this.problemWith(start);
    if (problem) return problem;
    const [, since = 0, floor = this.purged] = start ?? [];
    const newer = [...this.rows.values()]
      .filter(({ seq }) => seq > since)
      .sort((a, b) => a.seq - b.seq);
    const records = newer.slice(0, this.pageSize);
    const hasMore = newer.length > records.length;
    const end = hasMore ? records.at(-1)?.seq : this.seq;
    return { records, hasMore, cursor: this.seq ? `${this.epoch}.${end}.${floor}` : null };
  }

  private problemWith([epoch, since = 0, floor = 0]: readonly number[]): PullError | null {
    if (epoch !== this.epoch || since > this.seq) return 'ServerRestored';
    return Math.max(since, floor) < this.purged ? 'CursorExpired' : null;
  }

  /** Restores the state remembered by `backUp`. */
  backUp(): () => void {
    const rows = new Map(this.rows);
    const seq = this.seq;
    return () => {
      this.rows = new Map(rows);
      this.seq = seq;
      this.epoch += 1;
    };
  }

  purgeDeleted(): void {
    for (const [key, row] of this.rows) {
      if (row.deletedAt === null) continue;
      this.rows.delete(key);
      this.purged = Math.max(this.purged, row.seq);
    }
  }

  content(): Record<string, unknown> {
    const live = [...this.rows.entries()].filter(([, row]) => row.deletedAt === null);
    return Object.fromEntries(live.sort().map(([key, row]) => [key, row.payload]));
  }

  /** Removed parents count as missing, as on the server. */
  private isOrphan({ table, op, payload }: OutgoingChange): boolean {
    const link = PARENTS[table];
    if (!link || op === 'delete') return false;
    const parent = this.rows.get(keyOf({ table: link.table, id: String(payload?.[link.column]) }));
    return !parent || parent.deletedAt !== null;
  }

  private store(change: OutgoingChange): void {
    const known = this.rows.get(keyOf(change));
    const updatedAt = Math.min(change.updatedAt, this.now);
    if (known && known.updatedAt > updatedAt) this.lateEnd(known, change);
    else if (known || change.op === 'upsert') this.replace(change, known, updatedAt);
  }

  private replace(change: OutgoingChange, known: Stored | undefined, updatedAt: number): void {
    if (change.op === 'delete') {
      this.put(change, known, { updatedAt, deletedAt: updatedAt, payload: null });
      return;
    }
    const live = known?.deletedAt === null ? known.payload : null;
    const end = live && change.payload ? endToKeep(change.table, live, change.payload) : null;
    this.put(change, known, { updatedAt, deletedAt: null, payload: { ...change.payload, ...end } });
  }

  private lateEnd(known: Stored, { op, payload }: OutgoingChange): void {
    const live = known.deletedAt === null ? known.payload : null;
    if (op !== 'upsert' || !live || !payload || !endsRunning(known.table, live, payload)) return;
    const content = { ...live, ...endOf(payload) };
    this.put(known, known, { updatedAt: known.updatedAt, deletedAt: null, payload: content });
  }

  private put(
    { table, id }: Pick<Stored, 'table' | 'id'>,
    known: Stored | undefined,
    row: Pick<Stored, 'updatedAt' | 'deletedAt' | 'payload'>,
  ): void {
    this.seq += 1;
    this.rows.set(keyOf({ table, id }), {
      table,
      id,
      seq: this.seq,
      version: (known?.version ?? 0) + 1,
      ...row,
    });
  }
}

type Fault = 'before' | 'after' | null;

export interface FakeConnection {
  readonly gateway: SyncGateway;
  /** Loses the request or the answer of the next calls, in this order. */
  readonly faults: Fault[];
  error: PushError | null;
  onRequest: () => void;
}

export function connect(server: FakeServer): FakeConnection {
  const connection: FakeConnection = {
    faults: [],
    error: null,
    onRequest: () => undefined,
    gateway: {
      async push(changes) {
        const fault = connection.faults.shift() ?? null;
        server.batches.push(changes.map(({ id }) => id));
        if (connection.error) return err(connection.error);
        if (fault === 'before') return err('Offline');
        if (changes.some(({ id }) => server.unreadableIds.has(id))) return err('BatchRefused');
        const settlements = server.receive(changes);
        connection.onRequest();
        return fault === 'after' ? err('Offline') : ok(settlements);
      },
      async pull(cursor) {
        const fault = connection.faults.shift() ?? null;
        if (fault) return err('Offline');
        const page = server.page(cursor);
        connection.onRequest();
        return typeof page === 'string' ? err(page) : ok(page);
      },
    },
  };
  return connection;
}
