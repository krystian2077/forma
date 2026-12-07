import type { SyncGateway, SyncStore, Timers } from './ports';
import { runCycle, type CycleOutcome } from './syncCycle';

/** Lets a burst of edits leave in one batch. */
export const EDIT_DELAY_MS = 2_000;
export const FIRST_RETRY_MS = 2_000;
export const LAST_RETRY_MS = 5 * 60_000;

export interface SyncStatus {
  readonly isRunning: boolean;
  readonly last: CycleOutcome | 'Crashed' | null;
  /** Changes the server will never take; known after a cycle. */
  readonly stuck: number;
}

export interface SynchronizerDependencies {
  readonly store: SyncStore;
  readonly gateway: SyncGateway;
  readonly timers: Timers;
  /** From 0 to 1. */
  readonly random: () => number;
  readonly onCrash: (error: unknown) => void;
}

/** Decides when a cycle runs: one at a time, again after a failure, never after `stop`. */
export class Synchronizer {
  private status: SyncStatus = { isRunning: false, last: null, stuck: 0 };
  private isStopped = false;
  private isWanted = false;
  private failures = 0;
  private cancelTimer: () => void = () => undefined;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly deps: SynchronizerDependencies) {}

  readonly current = (): SyncStatus => this.status;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  /** The app started or came back, the connection returned, somebody signed in. */
  request(): void {
    if (this.isStopped) return;
    this.cancelTimer();
    if (this.status.isRunning) this.isWanted = true;
    else void this.run();
  }

  /** Something was written. An edit made during a cycle is followed by one more cycle. */
  edited(): void {
    if (this.isStopped) return;
    if (this.status.isRunning) this.isWanted = true;
    // While the server does not answer, edits must not shorten the wait.
    else if (this.failures === 0) this.schedule(EDIT_DELAY_MS);
  }

  stop(): void {
    this.isStopped = true;
    this.cancelTimer();
    this.listeners.clear();
  }

  private async run(): Promise<void> {
    this.isWanted = false;
    this.change({ ...this.status, isRunning: true });
    const outcome = await this.cycle();
    this.change({ isRunning: false, last: outcome, stuck: this.deps.store.stuck() });
    this.planNext(outcome);
  }

  private async cycle(): Promise<CycleOutcome | 'Crashed'> {
    const { store, gateway, timers, onCrash } = this.deps;
    const breathe = () => timers.breathe();
    try {
      return await runCycle({ store, gateway, breathe, isStopped: () => this.isStopped });
    } catch (error) {
      onCrash(error);
      return 'Crashed';
    }
  }

  private planNext(outcome: CycleOutcome | 'Crashed'): void {
    if (this.isStopped || outcome === 'Stopped') return;
    // Only a new sign-in helps, and that calls `request`.
    if (outcome === 'SignedOut') return;
    this.failures = outcome === 'Done' ? 0 : this.failures + 1;
    if (this.failures > 0) this.schedule(this.retryDelay());
    else if (this.isWanted) void this.run();
  }

  /** Half of the step is random, so phones do not return to a recovering server together. */
  private retryDelay(): number {
    const step = Math.min(FIRST_RETRY_MS * 2 ** (this.failures - 1), LAST_RETRY_MS);
    return step / 2 + (step / 2) * this.deps.random();
  }

  private schedule(delay: number): void {
    this.cancelTimer();
    this.cancelTimer = this.deps.timers.after(delay, () => this.request());
  }

  private change(status: SyncStatus): void {
    this.status = status;
    this.listeners.forEach((listener) => listener());
  }
}
