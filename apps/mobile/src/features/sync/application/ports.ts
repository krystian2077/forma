import type { TableName } from '@forma/api';

import type { Result } from '@/core/domain/Result';

export interface OutgoingChange {
  /** Changes with every edit, so an edit made while sending is not acknowledged by mistake. */
  readonly seq: number;
  readonly table: TableName;
  readonly id: string;
  readonly op: 'upsert' | 'delete';
  readonly updatedAt: number;
  readonly payload: Readonly<Record<string, unknown>> | null;
}

export interface IncomingRecord {
  readonly table: TableName;
  readonly id: string;
  readonly version: number;
  readonly updatedAt: number;
  readonly deletedAt: number | null;
  readonly payload: Readonly<Record<string, unknown>> | null;
}

/** `drop`: the server has it or has something newer. `park`: it will never accept this. */
export type Settlement =
  | { readonly seq: number; readonly kind: 'drop' }
  | { readonly seq: number; readonly kind: 'park'; readonly reason: string };

export interface Page {
  readonly records: readonly IncomingRecord[];
  readonly cursor: string | null;
  readonly hasMore: boolean;
}

export type ConnectionError = 'Offline' | 'ServerFailed' | 'SignedOut';
/** `BatchRefused`: the server could not even read the request. */
export type PushError = ConnectionError | 'BatchRefused';
export type PullError = ConnectionError | 'ServerRestored' | 'CursorExpired';

export interface SyncGateway {
  push(changes: readonly OutgoingChange[]): Promise<Result<readonly Settlement[], PushError>>;
  pull(cursor: string | null): Promise<Result<Page, PullError>>;
}

/** Every method is one transaction, so a killed app finds each step either done or not begun. */
export interface SyncStore {
  /** Parents before children, without the parked ones. */
  outgoing(limit: number): readonly OutgoingChange[];
  settle(settlements: readonly Settlement[]): void;
  cursor(): string | null;
  apply(records: readonly IncomingRecord[]): void;
  /** Only after the whole page was applied. */
  moveCursor(cursor: string | null): void;
  /** The server knows less than the phone: send everything again, delete nothing. */
  requeueEverything(): void;
  /** The phone missed deletions: pull everything, then `finishPull` drops what did not come. */
  startOver(): void;
  finishPull(): void;
  /** Changes the server refused for good; they stay on the phone. */
  stuck(): number;
}

export interface Timers {
  /** Returns the cancellation. */
  after(milliseconds: number, work: () => void): () => void;
  /** Lets touches and frames through between two slices of work. */
  breathe(): Promise<void>;
}
