import type { Payload, TableName } from '@forma/api';
import { integer, text } from 'drizzle-orm/sqlite-core';

export type Field<Table extends TableName, Name extends keyof Payload<Table>> = NonNullable<
  Payload<Table>[Name]
>;

export const flag = () => integer({ mode: 'boolean' });
export const json = () => text({ mode: 'json' });

/** Shared by every synchronized table. Column names equal the field names of the API. */
export const synced = () => ({
  id: text().primaryKey(),
  created_at: integer().notNull(),
  updated_at: integer().notNull(),
  deleted_at: integer(),
  version: integer().notNull().default(0),
});
