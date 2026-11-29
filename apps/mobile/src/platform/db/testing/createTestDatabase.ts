import SqliteDatabase from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

import type { Database } from '../Database';
import { LocalDatabase } from '../LocalDatabase';
import { migrate } from '../migrate';

/** The same engine as on the phone, in memory unless a file is given. */
export function createTestDatabase(file = ':memory:'): Database {
  const db = drizzle(new SqliteDatabase(file));
  migrate(db, () => undefined);
  return db;
}

export function createLocalDatabase(start = 1000) {
  let now = start;
  const local = new LocalDatabase(createTestDatabase(), { now: () => new Date(now) });
  const setTime = (time: number) => {
    now = time;
  };
  return { local, db: local.db, setTime };
}
