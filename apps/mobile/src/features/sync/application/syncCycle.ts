import type { OutgoingChange, Page, PullError, PushError, SyncGateway, SyncStore } from './ports';

/** The limit of the server. */
export const BATCH_SIZE = 200;
/** A slice has to fit in one frame next to everything else. */
export const SLICE_SIZE = 25;

export type CycleError = PushError | PullError;
/** `Stopped`: the account was closed meanwhile; nothing more may touch its data. */
export type CycleOutcome = 'Done' | 'Stopped' | CycleError;

export interface CycleDependencies {
  readonly store: SyncStore;
  readonly gateway: SyncGateway;
  readonly breathe: () => Promise<void>;
  readonly isStopped: () => boolean;
}

class Halt extends Error {
  constructor(readonly outcome: CycleOutcome) {
    super(outcome);
  }
}

class Cycle {
  constructor(private readonly deps: CycleDependencies) {}

  async push(): Promise<void> {
    let limit = BATCH_SIZE;
    for (;;) {
      const batch = this.deps.store.outgoing(limit);
      if (batch.length === 0) return;
      const isSent = await this.send(batch);
      // A request the server cannot read holds one bad change: halving finds it.
      limit = isSent ? BATCH_SIZE : Math.max(1, Math.floor(batch.length / 2));
    }
  }

  async pull(): Promise<void> {
    for (;;) {
      const page = await this.deps.gateway.pull(this.deps.store.cursor());
      this.continueOrHalt();
      if (!page.ok) throw new Halt(page.error);
      await this.apply(page.value);
      if (!page.value.hasMore) break;
    }
    this.deps.store.finishPull();
  }

  private async send(batch: readonly OutgoingChange[]): Promise<boolean> {
    const { gateway, store } = this.deps;
    const result = await gateway.push(batch);
    this.continueOrHalt();
    if (result.ok) {
      // Without this an empty answer would be sent the same changes forever.
      if (result.value.length === 0) throw new Halt('ServerFailed');
      store.settle(result.value);
      return true;
    }
    if (result.error !== 'BatchRefused') throw new Halt(result.error);
    const [only] = batch;
    if (batch.length > 1 || !only) return false;
    store.settle([{ seq: only.seq, kind: 'park', reason: 'unreadable' }]);
    return true;
  }

  private async apply({ records, cursor }: Page): Promise<void> {
    const { store, breathe } = this.deps;
    for (let start = 0; start < records.length; start += SLICE_SIZE) {
      store.apply(records.slice(start, start + SLICE_SIZE));
      await breathe();
      this.continueOrHalt();
    }
    store.moveCursor(cursor);
  }

  private continueOrHalt(): void {
    if (this.deps.isStopped()) throw new Halt('Stopped');
  }
}

async function attempt(cycle: Cycle): Promise<CycleOutcome> {
  try {
    await cycle.push();
    await cycle.pull();
    return 'Done';
  } catch (error) {
    if (error instanceof Halt) return error.outcome;
    throw error;
  }
}

/** Everything out, then everything in. Safe to kill and repeat at any point. */
export async function runCycle(deps: CycleDependencies): Promise<CycleOutcome> {
  const cycle = new Cycle(deps);
  const outcome = await attempt(cycle);
  if (outcome === 'ServerRestored') deps.store.requeueEverything();
  else if (outcome === 'CursorExpired') deps.store.startOver();
  else return outcome;
  // Once: a server that keeps answering the same must not spin the phone.
  return attempt(cycle);
}
