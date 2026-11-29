import { performances } from '../domain/lifts';
import { recordsOf, type ExerciseRecords } from '../domain/records';
import type { HistoryRepository } from './ports';

const NONE: ExerciseRecords = recordsOf([]);

/**
 * Records follow from sets. Instead of marking what changed, the keeper compares fingerprints: it
 * does not matter whether a set came from here, from a correction, from another phone, or whether
 * the app was killed in between.
 */
export class RecordKeeper {
  private readonly listeners = new Set<() => void>();
  private running: Promise<void> | null = null;
  private isWanted = false;
  private isStopped = false;

  constructor(
    private readonly repository: HistoryRepository,
    private readonly breathe: () => Promise<void>,
  ) {}

  of(exerciseId: string): ExerciseRecords {
    return this.repository.records(exerciseId) ?? NONE;
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  /** At once, for a handful of exercises: the end of a workout, a correction. */
  refreshNow(exerciseIds: readonly string[]): void {
    const current = this.repository.fingerprints();
    const known = this.repository.knownFingerprints();
    const outdated = [...new Set(exerciseIds)].filter((id) => current.get(id) !== known.get(id));
    this.repository.atomically(() => outdated.forEach((id) => this.compute(id, current.get(id))));
    if (outdated.length > 0) this.announce();
  }

  /** Everything, giving way to touches after each exercise. One run at a time. */
  refresh(): Promise<void> {
    this.isWanted = true;
    // Not before this call returns: a request from inside the run has to find it running.
    this.running ??= Promise.resolve()
      .then(() => this.run())
      .finally(() => {
        this.running = null;
      });
    return this.running;
  }

  stop(): void {
    this.isStopped = true;
    this.listeners.clear();
  }

  private async run(): Promise<void> {
    while (this.isWanted && !this.isStopped) {
      this.isWanted = false;
      await this.runOnce();
    }
  }

  private async runOnce(): Promise<void> {
    const current = this.repository.fingerprints();
    const known = this.repository.knownFingerprints();
    const all = new Set([...current.keys(), ...known.keys()]);
    let hasChanged = false;
    for (const id of all) {
      if (current.get(id) === known.get(id)) continue;
      if (this.isStopped) return;
      this.compute(id, current.get(id));
      hasChanged = true;
      await this.breathe();
    }
    if (hasChanged) this.announce();
  }

  /** The fingerprint is older than the sets read after it, so a set in between is found again. */
  private compute(exerciseId: string, fingerprint: string | undefined): void {
    if (fingerprint === undefined) {
      this.repository.dropRecords(exerciseId);
      return;
    }
    const records = recordsOf(performances(this.repository.setsOf(exerciseId)));
    this.repository.keepRecords(exerciseId, fingerprint, records);
  }

  private announce(): void {
    this.listeners.forEach((listener) => listener());
  }
}
