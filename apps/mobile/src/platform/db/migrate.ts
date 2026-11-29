import { sql } from 'drizzle-orm';

import type { Database } from './Database';
import { MIGRATIONS } from './migrations';

const BREAKPOINT = '--> statement-breakpoint';

const versionOf = (db: Database): number =>
  db.get<{ user_version: number }>(sql`PRAGMA user_version`).user_version;

function apply(db: Database, migration: string, version: number): void {
  db.transaction((tx) => {
    for (const statement of migration.split(BREAKPOINT)) tx.run(sql.raw(statement));
    tx.run(sql.raw(`PRAGMA user_version = ${version}`));
  });
}

/**
 * Each migration and its version number are one transaction, so a killed app resumes exactly
 * where it stopped. The backup is made only of a database that already holds data.
 */
export function migrate(
  db: Database,
  backUp: () => void,
  migrations: readonly string[] = MIGRATIONS,
): void {
  const current = versionOf(db);
  if (current > 0 && current < migrations.length) backUp();
  migrations.forEach((migration, index) => {
    if (index >= current) apply(db, migration, index + 1);
  });
}
