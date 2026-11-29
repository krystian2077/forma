import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';

import type { ExerciseCatalog } from '../application/ports';
import { ExerciseSearch } from '../domain/search/ExerciseSearch';

const LibraryContext = createContext<ExerciseCatalog | null>(null);

interface LibraryProviderProps {
  readonly exercises: ExerciseCatalog | null;
  readonly children: ReactNode;
}

export const LibraryProvider = ({ exercises, children }: LibraryProviderProps) => (
  <LibraryContext value={exercises}>{children}</LibraryContext>
);

const nothing = { all: () => EMPTY, subscribe: () => () => undefined };
const EMPTY: ReturnType<ExerciseCatalog['all']> = [];

/** Prepared once and again only when the library changes. */
export function useExerciseSearch(): ExerciseSearch {
  const catalog = useContext(LibraryContext) ?? nothing;
  const exercises = useSyncExternalStore(catalog.subscribe, catalog.all);
  return useMemo(() => new ExerciseSearch(exercises), [exercises]);
}
