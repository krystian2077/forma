import { drizzle } from 'drizzle-orm/expo-sqlite';
import {
  backupDatabaseSync,
  deleteDatabaseSync,
  openDatabaseSync,
  type SQLiteDatabase,
} from 'expo-sqlite';

import { migrate } from './migrate';
import type { OpenDatabase } from './DatabaseHandle';

function copyTo(name: string, source: SQLiteDatabase): void {
  const destination = openDatabaseSync(name);
  try {
    backupDatabaseSync({ sourceDatabase: source, destDatabase: destination });
  } finally {
    destination.closeSync();
  }
}

function removeIfPresent(name: string): void {
  try {
    deleteDatabaseSync(name);
  } catch {
    // A backup exists only after a migration.
  }
}

/** One file per account (ADR 0034): data of two people on one phone cannot mix. */
export function openDatabase(userId: string): OpenDatabase {
  const name = `forma-${userId}`;
  const client = openDatabaseSync(`${name}.db`);
  client.execSync('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;');
  const db = drizzle(client);
  migrate(db, () => copyTo(`${name}.backup.db`, client));
  return {
    db,
    close: () => client.closeSync(),
    erase() {
      client.closeSync();
      deleteDatabaseSync(`${name}.db`);
      removeIfPresent(`${name}.backup.db`);
    },
  };
}
