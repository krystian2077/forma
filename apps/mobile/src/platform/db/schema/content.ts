import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { flag, json } from '../columns';

export type ContentKind = 'exercises' | 'programs';

/** Shared by everybody and read only, so it never goes through the outbox. */
export const contentItems = sqliteTable('content_items', {
  id: text().primaryKey(),
  kind: text().$type<ContentKind>().notNull(),
  data: json().$type<Readonly<Record<string, unknown>>>().notNull(),
  // Withdrawn items stay: plans and history point at them.
  is_retired: flag().notNull().default(false),
});

export const contentState = sqliteTable('content_state', {
  kind: text().$type<ContentKind>().primaryKey(),
  /** What the server had when it was last asked. */
  version: integer().notNull().default(0),
  /** The copy inside the app that was last put into this database. */
  bundle: text().notNull().default(''),
});
