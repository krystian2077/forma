import type { Database } from './Database';

export interface OpenDatabase {
  readonly db: Database;
  close(): void;
  /** Closes and removes the file together with its backup. */
  erase(): void;
}
