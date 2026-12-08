import type { LocalDatabase } from '@/platform/db/LocalDatabase';

import type { Pose } from '../domain/bodyPhoto';
import {
  BodyPhotoStore,
  type BodyPhotoRepository,
  type PhotoFiles,
  type PhotoPicker,
  type PhotoSource,
  type Picked,
  type StoredPhoto,
} from '../application/BodyPhotoStore';
import { ProfileStore } from '../application/ProfileStore';
import { createSqliteBodyPhotos } from '../infrastructure/sqliteBodyPhotos';
import { createSqliteBodyWeight, createSqliteProfile } from '../infrastructure/sqliteProfile';

/** Photos in memory, for tests and the preview in the browser. */
export function createMemoryPhotoRepository(): BodyPhotoRepository {
  let rows: StoredPhoto[] = [];
  return {
    all: () => [...rows].sort((a, b) => a.date.localeCompare(b.date)),
    insert: (photo) => void (rows = [...rows, photo]),
    setPose: (id: string, pose: Pose) =>
      void (rows = rows.map((row) => (row.id === id ? { ...row, pose } : row))),
    remove: (id) => void (rows = rows.filter((row) => row.id !== id)),
  };
}

interface FakePhotoFiles extends PhotoFiles {
  readonly kept: ReadonlySet<string>;
  failing: boolean;
  /** What an update of the app does to its folder. */
  moveTo(folder: string): void;
}

/** Files that exist only as names. */
export function createFakePhotoFiles() {
  const kept = new Set<string>();
  let folder = 'file:///photos/';
  const files: FakePhotoFiles = {
    kept,
    failing: false,
    moveTo: (next) => void (folder = next),
    async keep(temporary, id) {
      if (files.failing) throw new Error('disk full');
      const file = `${id}.${temporary.split('.').at(-1) ?? 'jpg'}`;
      kept.add(file);
      return file;
    },
    uriOf: (file) => `${folder}${file}`,
    remove: (file) => void kept.delete(file),
    removeAll: () => kept.clear(),
  };
  return files;
}

/** Answers what the test told it to. */
export function createFakePicker(answer: Picked = { kind: 'picked', uri: 'file:///cache/a.jpg' }) {
  const asked: PhotoSource[] = [];
  const picker: PhotoPicker & { answer: Picked; readonly asked: readonly PhotoSource[] } = {
    answer,
    asked,
    async pick(source) {
      asked.push(source);
      return picker.answer;
    },
  };
  return picker;
}

/** Real rows in the test database, fake files and a picker the test answers for. */
export function createTestBodyPhotos(local: LocalDatabase, today = '2026-11-30') {
  const picker = createFakePicker();
  let count = 0;
  const store = new BodyPhotoStore({
    repository: createSqliteBodyPhotos(local),
    files: createFakePhotoFiles(),
    picker,
    ids: { next: () => `photo-${(count += 1)}` },
    today: () => today,
  });
  return { store, picker };
}

/** The person of a screen test: profile, weight and photos in the test database. */
export function createTestPerson(
  local: LocalDatabase,
  { userId, now }: { userId: string; now: number },
) {
  let count = 0;
  const photos = createTestBodyPhotos(local);
  return {
    person: new ProfileStore(createSqliteProfile(local, userId)),
    bodyWeight: createSqliteBodyWeight({
      local,
      ids: { next: () => `weight-${(count += 1)}` },
      now: () => now,
    }),
    bodyPhotos: photos.store,
    photoPicker: photos.picker,
  };
}
