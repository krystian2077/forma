import { sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { json } from '../columns';

/** What follows from the sets of an exercise. Computed on every phone, so never in the outbox. */
export const exerciseRecords = sqliteTable('exercise_records', {
  exercise_id: text().primaryKey(),
  /** Of the sets it was computed from. */
  fingerprint: text().notNull(),
  data: json().notNull(),
});
