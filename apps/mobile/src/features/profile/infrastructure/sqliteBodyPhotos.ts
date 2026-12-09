import { asc, eq, sql } from 'drizzle-orm';

import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { bodyPhotos } from '@/platform/db/schema/wellbeing';

import type { BodyPhotoRepository } from '../application/BodyPhotoStore';

/** Straight into the table, past the outbox: these rows never leave the phone (rule 7). */
export function createSqliteBodyPhotos(local: LocalDatabase): BodyPhotoRepository {
  const { db } = local;
  return {
    all: () =>
      db
        .select()
        .from(bodyPhotos)
        .orderBy(asc(bodyPhotos.date), sql`rowid`)
        .all()
        .map(({ id, date, file_uri: file, pose }) => ({ id, date, file, pose })),
    insert: ({ id, date, file, pose }) =>
      void db.insert(bodyPhotos).values({ id, date, file_uri: file, pose }).run(),
    setPose: (id, pose) =>
      void db.update(bodyPhotos).set({ pose }).where(eq(bodyPhotos.id, id)).run(),
    remove: (id) => void db.delete(bodyPhotos).where(eq(bodyPhotos.id, id)).run(),
  };
}
