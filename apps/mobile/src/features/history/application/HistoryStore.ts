import type { HistoryRepository } from './ports';
import type { RecordKeeper } from './RecordKeeper';

/** What the screens of the past read from. */
export interface HistoryStore {
  readonly repository: HistoryRepository;
  readonly records: RecordKeeper;
}
