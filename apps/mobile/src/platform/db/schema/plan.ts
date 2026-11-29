import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { flag, json, synced, type Field } from '../columns';

export const plans = sqliteTable('plans', {
  ...synced(),
  name: text().notNull(),
  source: text().$type<Field<'plans', 'source'>>().notNull(),
  program_id: text(),
  program_version: integer(),
  length_weeks: integer(),
  start_date: text(),
  status: text().$type<Field<'plans', 'status'>>().notNull(),
  archived_at: integer(),
});

export const planDays = sqliteTable(
  'plan_days',
  {
    ...synced(),
    plan_id: text().notNull(),
    name: text().notNull(),
    weekdays: json().$type<Field<'plan_days', 'weekdays'>>().notNull(),
    position: integer().notNull(),
    estimated_minutes: integer(),
    rest_default_s: integer(),
  },
  (table) => [index('plan_days_by_plan').on(table.plan_id, table.position)],
);

export const planItems = sqliteTable(
  'plan_items',
  {
    ...synced(),
    plan_day_id: text().notNull(),
    exercise_id: text().notNull(),
    position: integer().notNull(),
    set_type: text().$type<Field<'plan_items', 'set_type'>>().notNull(),
    sets: integer().notNull(),
    reps_min: integer(),
    reps_max: integer(),
    duration_s: integer(),
    distance_m: integer(),
    rest_s: integer(),
    unilateral: flag(),
    superset_group: text(),
    warmup_sets: integer().notNull(),
    note: text(),
  },
  (table) => [index('plan_items_by_day').on(table.plan_day_id, table.position)],
);

export const proposals = sqliteTable('proposals', {
  ...synced(),
  kind: text().$type<Field<'proposals', 'kind'>>().notNull(),
  payload: json().$type<Field<'proposals', 'payload'>>().notNull(),
  status: text().$type<Field<'proposals', 'status'>>().notNull(),
  resolved_at: integer(),
  undo_payload: json().$type<Field<'proposals', 'undo_payload'>>(),
});
