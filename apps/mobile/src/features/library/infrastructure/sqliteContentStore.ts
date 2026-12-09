import { eq } from 'drizzle-orm';

import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { exercises as ownExercises } from '@/platform/db/schema/account';
import { contentItems, contentState } from '@/platform/db/schema/content';

import type { ContentItem, ContentKind, ContentStore, ExerciseCatalog } from '../application/ports';
import type { Exercise } from '../domain/Exercise';
import { toExercise, toOwnExercise, type ExerciseData } from './toExercise';

const versionOf = (data: Readonly<Record<string, unknown>>): number => Number(data['version'] ?? 0);

export interface SqliteLibrary {
  readonly store: ContentStore;
  readonly exercises: ExerciseCatalog;
}

/** One object behind both ports, so the catalog hears about every write of the store. */
export function createSqliteLibrary(
  local: LocalDatabase,
  language: () => 'pl' | 'en' = () => 'pl',
): SqliteLibrary {
  const { db } = local;
  const listeners = new Set<() => void>();
  let cached: {
    all: readonly Exercise[];
    byId: ReadonlyMap<string, Exercise>;
    language: 'pl' | 'en';
  } | null = null;

  const announce = () => {
    cached = null;
    listeners.forEach((listener) => listener());
  };

  const stateOf = (kind: ContentKind) =>
    db.select().from(contentState).where(eq(contentState.kind, kind)).get();

  const changeState = (kind: ContentKind, change: { version?: number; bundle?: string }) =>
    void db
      .insert(contentState)
      .values({ kind, ...change })
      .onConflictDoUpdate({ target: contentState.kind, set: change })
      .run();

  const put = (kind: ContentKind, { id, data, isRetired }: ContentItem) =>
    void db
      .insert(contentItems)
      .values({ id, kind, data, is_retired: isRetired })
      .onConflictDoUpdate({ target: contentItems.id, set: { data, is_retired: isRetired } })
      .run();

  // A change of language reads the catalog again, in the other language.
  const current = () => (cached?.language === language() ? cached : load());

  const load = () => {
    const rows = db.select().from(contentItems).where(eq(contentItems.kind, 'exercises')).all();
    const shared = rows.map(({ id, data, is_retired: isRetired }) => ({
      isRetired,
      exercise: toExercise(id, data as unknown as ExerciseData, language()),
    }));
    const own = db
      .select()
      .from(ownExercises)
      .all()
      .map((row) => ({ isRetired: row.deleted_at !== null, exercise: toOwnExercise(row) }));
    const read = [...own, ...shared];
    cached = {
      all: read.filter(({ isRetired }) => !isRetired).map(({ exercise }) => exercise),
      byId: new Map(read.map(({ exercise }) => [exercise.id, exercise])),
      language: language(),
    };
    return cached;
  };

  local.subscribe((tables) => {
    if (tables.has('exercises')) announce();
  });

  const store: ContentStore = {
    version: (kind) => stateOf(kind)?.version ?? 0,
    bundle: (kind) => stateOf(kind)?.bundle ?? '',
    addBundled(kind, items) {
      db.transaction(() => {
        for (const { id, data } of items) {
          const known = db.select().from(contentItems).where(eq(contentItems.id, id)).get();
          if (known && versionOf(known.data) >= versionOf(data)) continue;
          put(kind, { id, data, isRetired: known?.is_retired ?? false });
        }
      });
    },
    apply(kind, items) {
      db.transaction(() => items.forEach((item) => put(kind, item)));
    },
    finishBundle(kind, bundle) {
      changeState(kind, { bundle });
      announce();
    },
    moveVersion(kind, version) {
      changeState(kind, { version });
      announce();
    },
  };

  const exercises: ExerciseCatalog = {
    all: () => current().all,
    find: (id) => current().byId.get(id) ?? null,
    substitutesOf(id) {
      const { all, byId } = current();
      const keys = byId.get(id)?.substitutes ?? [];
      return keys.flatMap((key) => all.filter((exercise) => exercise.key === key));
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };

  return { store, exercises };
}
