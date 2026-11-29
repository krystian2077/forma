import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { flag, synced, type Field } from '../columns';

export const sessions = sqliteTable(
  'sessions',
  {
    ...synced(),
    plan_day_id: text(),
    name_snapshot: text().notNull(),
    local_date: text().notNull(),
    started_at: integer().notNull(),
    ended_at: integer(),
    status: text().$type<Field<'sessions', 'status'>>().notNull(),
    duration_s: integer().notNull(),
    total_volume_g: integer().notNull(),
    total_sets: integer().notNull(),
    note: text(),
    source: text().$type<Field<'sessions', 'source'>>().notNull(),
    recovery_adjustment: integer(),
  },
  (table) => [index('sessions_by_start').on(table.started_at)],
);

export const sessionExercises = sqliteTable(
  'session_exercises',
  {
    ...synced(),
    session_id: text().notNull(),
    exercise_id: text().notNull(),
    position: integer().notNull(),
    plan_item_id: text(),
    skipped: flag().notNull(),
    swapped_from_id: text(),
    superset_group: text(),
    set_type: text().$type<Field<'session_exercises', 'set_type'>>().notNull(),
  },
  (table) => [
    index('session_exercises_by_session').on(table.session_id, table.position),
    index('session_exercises_by_exercise').on(table.exercise_id),
  ],
);

export const sets = sqliteTable(
  'sets',
  {
    ...synced(),
    session_exercise_id: text().notNull(),
    position: integer().notNull(),
    side: text().$type<Field<'sets', 'side'>>().notNull(),
    is_warmup: flag().notNull(),
    weight_g: integer(),
    added_weight_g: integer(),
    assist_g: integer(),
    reps: integer(),
    duration_s: integer(),
    distance_m: integer(),
    incline: integer(),
    level: integer(),
    completed_at: integer().notNull(),
    rpe: integer(),
  },
  (table) => [index('sets_by_exercise').on(table.session_exercise_id, table.position)],
);

export const records = sqliteTable(
  'records',
  {
    ...synced(),
    exercise_id: text().notNull(),
    kind: text().$type<Field<'records', 'kind'>>().notNull(),
    value: integer().notNull(),
    reps: integer(),
    weight_g: integer(),
    set_id: text(),
    achieved_at: integer().notNull(),
  },
  (table) => [index('records_by_exercise').on(table.exercise_id, table.kind)],
);

export const badges = sqliteTable('badges', {
  ...synced(),
  kind: text().notNull(),
  level: integer(),
  achieved_at: integer().notNull(),
  session_id: text(),
});
