import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

/** Either driver: expo-sqlite on the phone, better-sqlite3 in tests. Both are synchronous. */
export type Database = BaseSQLiteDatabase<'sync', unknown>;
