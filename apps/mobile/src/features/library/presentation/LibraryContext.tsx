import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';

import type { ExerciseCatalog, ExerciseNotes } from '../application/ports';
import type { Exercise } from '../domain/Exercise';
import { ExerciseSearch } from '../domain/search/ExerciseSearch';

interface Library {
  readonly exercises: ExerciseCatalog;
  readonly notes: ExerciseNotes;
}

const NONE: readonly Exercise[] = [];
const neverChanges = () => () => undefined;

/** Before signing in there is no library. */
const EMPTY: Library = {
  exercises: {
    all: () => NONE,
    find: () => null,
    substitutesOf: () => NONE,
    subscribe: neverChanges,
  },
  notes: { get: () => '', set: () => undefined, subscribe: neverChanges },
};

const LibraryContext = createContext<Library>(EMPTY);

interface LibraryProviderProps {
  readonly library: Library | null;
  readonly children: ReactNode;
}

export const LibraryProvider = ({ library, children }: LibraryProviderProps) => (
  <LibraryContext value={library ?? EMPTY}>{children}</LibraryContext>
);

/** Prepared once and again only when the library changes. */
export function useExerciseSearch(): ExerciseSearch {
  const { exercises } = useContext(LibraryContext);
  const all = useSyncExternalStore(exercises.subscribe, exercises.all);
  return useMemo(() => new ExerciseSearch(all), [all]);
}

export function useExercise(id: string): Exercise | null {
  const { exercises } = useContext(LibraryContext);
  return useSyncExternalStore(exercises.subscribe, () => exercises.find(id));
}

export function useSubstitutes(id: string): readonly Exercise[] {
  const { exercises } = useContext(LibraryContext);
  const all = useSyncExternalStore(exercises.subscribe, exercises.all);
  return useMemo(() => (all.length > 0 ? exercises.substitutesOf(id) : NONE), [all, exercises, id]);
}

export function useMachineNote(id: string): [string, (note: string) => void] {
  const { notes } = useContext(LibraryContext);
  const note = useSyncExternalStore(notes.subscribe, () => notes.get(id));
  return [note, (next) => notes.set(id, next)];
}
