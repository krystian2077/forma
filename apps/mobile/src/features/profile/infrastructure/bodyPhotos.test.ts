import { backupOf } from '@/platform/db/backup';
import { outbox } from '@/platform/db/schema/sync';
import { createLocalDatabase } from '@/platform/db/testing/createTestDatabase';

import { createSqliteBodyPhotos } from './sqliteBodyPhotos';

const photo = (id: string, date: string) =>
  ({ id, date, file: `${id}.jpg`, pose: 'front' }) as const;

describe('body photos on the phone', () => {
  it('are listed by day, and in the order they were taken within a day', () => {
    const { local } = createLocalDatabase();
    const photos = createSqliteBodyPhotos(local);
    photos.insert(photo('b', '2026-11-30'));
    photos.insert(photo('c', '2026-11-30'));
    photos.insert(photo('a', '2026-11-02'));

    expect(photos.all().map(({ id }) => id)).toEqual(['a', 'b', 'c']);
  });

  it('change their pose and go away', () => {
    const { local } = createLocalDatabase();
    const photos = createSqliteBodyPhotos(local);
    photos.insert(photo('a', '2026-11-02'));
    photos.insert(photo('b', '2026-11-03'));

    photos.setPose('a', 'side');
    photos.remove('b');

    expect(photos.all()).toEqual([{ ...photo('a', '2026-11-02'), pose: 'side' }]);
  });

  it('are never queued for the server nor written into a copy (rule 7)', () => {
    const { local, db } = createLocalDatabase();
    createSqliteBodyPhotos(local).insert(photo('a', '2026-11-02'));

    expect(db.select().from(outbox).all()).toEqual([]);
    const copy = backupOf(local, 0);
    expect(copy).not.toContain('body_photos');
    expect(copy).not.toContain('a.jpg');
  });
});
