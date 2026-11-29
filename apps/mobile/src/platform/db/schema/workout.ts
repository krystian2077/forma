import { sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { json } from '../columns';

/** What is being typed during a workout. Only on this phone: it has no place in the outbox. */
export const workoutProgress = sqliteTable('workout_progress', {
  session_id: text().primaryKey(),
  data: json().notNull(),
});
