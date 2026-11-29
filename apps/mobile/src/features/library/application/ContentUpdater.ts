import type { Bundle, ContentGateway, ContentKind, ContentStore } from './ports';

const KINDS: readonly ContentKind[] = ['exercises', 'programs'];
/** Fits in a frame next to everything else. */
export const SLICE = 20;
/** Content changes a few times a month; asking at every return to the app would be a waste. */
export const CHECK_EVERY_MS = 6 * 3_600_000;

interface ContentUpdaterDependencies {
  readonly store: ContentStore;
  readonly gateway: ContentGateway;
  readonly bundle: () => Bundle;
  readonly breathe: () => Promise<void>;
  readonly now: () => number;
}

/** Fills the library from the copy in the app, then keeps it up to date. */
export class ContentUpdater {
  private isStopped = false;
  private running: Promise<void> | null = null;
  private checkedAt = -Infinity;

  constructor(private readonly deps: ContentUpdaterDependencies) {}

  /** Safe to call often, to interrupt and to repeat. */
  run(): Promise<void> {
    this.running ??= this.update().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  stop(): void {
    this.isStopped = true;
  }

  private async update(): Promise<void> {
    for (const kind of KINDS) await this.unpack(kind);
    const { now } = this.deps;
    if (this.isStopped || now() - this.checkedAt < CHECK_EVERY_MS) return;
    if (await this.download()) this.checkedAt = now();
  }

  private async unpack(kind: ContentKind): Promise<void> {
    if (this.isStopped) return;
    const { store } = this.deps;
    const bundle = this.deps.bundle();
    if (store.bundle(kind) === bundle.hash) return;
    const isComplete = await this.inSlices(bundle.items(kind), (slice) =>
      store.addBundled(kind, slice),
    );
    if (isComplete) store.finishBundle(kind, bundle.hash);
  }

  private async download(): Promise<boolean> {
    const { gateway, store } = this.deps;
    const versions = await gateway.versions();
    if (!versions.ok || this.isStopped) return false;
    for (const kind of KINDS) {
      // Different, not newer: a restored server may have an older version.
      if (versions.value[kind] === store.version(kind)) continue;
      if (!(await this.downloadKind(kind, versions.value[kind]))) return false;
    }
    return true;
  }

  private async downloadKind(kind: ContentKind, newest: number): Promise<boolean> {
    const { gateway, store } = this.deps;
    const known = store.version(kind);
    const changes = await gateway.changesSince(kind, newest < known ? 0 : known);
    if (!changes.ok || this.isStopped) return false;
    const { items, version } = changes.value;
    const isComplete = await this.inSlices(items, (slice) => store.apply(kind, slice));
    if (isComplete) store.moveVersion(kind, version);
    return isComplete;
  }

  private async inSlices<Item>(
    items: readonly Item[],
    work: (slice: readonly Item[]) => void,
  ): Promise<boolean> {
    for (let start = 0; start < items.length; start += SLICE) {
      work(items.slice(start, start + SLICE));
      await this.deps.breathe();
      if (this.isStopped) return false;
    }
    return true;
  }
}
