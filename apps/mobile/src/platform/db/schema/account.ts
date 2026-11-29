import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { flag, json, synced, type Field } from '../columns';

export const profile = sqliteTable('profile', {
  ...synced(),
  display_name: text().notNull(),
  height_mm: integer(),
  birth_year: integer(),
  goal: text().$type<Field<'profile', 'goal'>>(),
  weight_unit: text().$type<Field<'profile', 'weight_unit'>>().notNull(),
  distance_unit: text().$type<Field<'profile', 'distance_unit'>>().notNull(),
  locale: text().$type<Field<'profile', 'locale'>>().notNull(),
  onboarding_step: text().notNull(),
});

export const settings = sqliteTable('settings', {
  ...synced(),
  key: text().notNull(),
  // A JSON null is stored as NULL.
  value: json(),
});

export const screenLayouts = sqliteTable('screen_layouts', {
  ...synced(),
  screen: text().$type<Field<'screen_layouts', 'screen'>>().notNull(),
  cards: json().$type<Field<'screen_layouts', 'cards'>>().notNull(),
});

export const exercises = sqliteTable('exercises', {
  ...synced(),
  name: text().notNull(),
  equipment: text().$type<Field<'exercises', 'equipment'>>().notNull(),
  primary_muscles: json().$type<Field<'exercises', 'primary_muscles'>>().notNull(),
  secondary_muscles: json().$type<Field<'exercises', 'secondary_muscles'>>().notNull(),
  unilateral: flag().notNull(),
  default_set_type: text().$type<Field<'exercises', 'default_set_type'>>().notNull(),
  note: text(),
});

export const userExercisePrefs = sqliteTable('user_exercise_prefs', {
  ...synced(),
  exercise_id: text().notNull(),
  machine_note: text(),
  pinned: flag().notNull(),
  preferred_substitute_id: text(),
});
