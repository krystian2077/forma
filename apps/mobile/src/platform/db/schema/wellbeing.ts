import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { flag, json, synced, type Field } from '../columns';

export const bodyMeasurements = sqliteTable('body_measurements', {
  ...synced(),
  date: text().notNull(),
  weight_g: integer(),
  waist_mm: integer(),
  // Rows from Apple Health stay on this phone; the outbox refuses them.
  source: text().$type<Field<'body_measurements', 'source'> | 'health_local'>().notNull(),
  // Added later: ALTER TABLE puts them after everything else.
  chest_mm: integer(),
  belly_mm: integer(),
  hips_mm: integer(),
  arm_mm: integer(),
  thigh_mm: integer(),
  calf_mm: integer(),
});

export const supplements = sqliteTable('supplements', {
  ...synced(),
  name: text().notNull(),
  abbr: text().notNull(),
  color: text().notNull(),
  dose_value: integer().notNull(),
  dose_unit: text().$type<Field<'supplements', 'dose_unit'>>().notNull(),
  time_of_day: text().$type<Field<'supplements', 'time_of_day'>>().notNull(),
  time: text(),
  days: text().$type<Field<'supplements', 'days'>>().notNull(),
  weekdays: json().$type<Field<'supplements', 'weekdays'>>().notNull(),
  reminder: flag().notNull(),
  servings_per_pack: integer(),
  servings_left: integer(),
  note: text(),
  position: integer().notNull(),
  archived: flag().notNull(),
});

export const supplementLogs = sqliteTable(
  'supplement_logs',
  {
    ...synced(),
    supplement_id: text().notNull(),
    date: text().notNull(),
    taken_at: integer().notNull(),
    skipped: flag().notNull(),
  },
  (table) => [index('supplement_logs_by_day').on(table.date, table.supplement_id)],
);

export const recipes = sqliteTable('recipes', {
  ...synced(),
  title: text().notNull(),
  category: text().notNull(),
  minutes: integer().notNull(),
  servings: integer().notNull(),
  kcal: integer(),
  protein_g: integer(),
  carbs_g: integer(),
  fat_g: integer(),
  ingredients: json().$type<Field<'recipes', 'ingredients'>>().notNull(),
  steps: json().$type<Field<'recipes', 'steps'>>().notNull(),
  tags: json().$type<Field<'recipes', 'tags'>>().notNull(),
});

export const reminders = sqliteTable('reminders', {
  ...synced(),
  title: text().notNull(),
  time: text().notNull(),
  weekdays: json().$type<Field<'reminders', 'weekdays'>>().notNull(),
  enabled: flag().notNull(),
  kind: text().$type<Field<'reminders', 'kind'>>().notNull(),
  ref_id: text(),
});

// Never synchronized: no outbox entry can name the two tables below.
export const localHealthSamples = sqliteTable('local_health_samples', {
  session_id: text().primaryKey(),
  avg_hr: integer(),
  max_hr: integer(),
  active_kcal: integer(),
  hr_series: json(),
});

export const bodyPhotos = sqliteTable('body_photos', {
  id: text().primaryKey(),
  date: text().notNull(),
  file_uri: text().notNull(),
  pose: text().$type<'front' | 'side' | 'back'>().notNull(),
});
