import type { HistoryRepository } from './ports';
import type { RecordKeeper } from './RecordKeeper';

/** What the screens of the past read from. */
export interface HistoryStore {
  readonly repository: HistoryRepository;
  readonly records: RecordKeeper;
  /** Not during a workout: until its end the past stays as it was. */
  readonly changes: {
    version(): number;
    subscribe(listener: () => void): () => void;
  };
}
