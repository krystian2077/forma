import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';

import type { BodyPhotoStore } from '../application/BodyPhotoStore';
import type { BodyWeight } from '../application/BodyWeight';
import type { BodyPhoto } from '../domain/bodyPhoto';
import type { Profile, ProfileStore } from '../application/ProfileStore';
import type { Measurement } from '../domain/bodyWeight';
import type { Circumference } from '../domain/circumference';

interface Person {
  readonly person: ProfileStore;
  readonly bodyWeight: BodyWeight;
  readonly bodyPhotos: BodyPhotoStore;
}

const PersonContext = createContext<Person | null>(null);

interface PersonProviderProps {
  readonly person: Person | null;
  readonly children: ReactNode;
}

export const PersonProvider = ({ person, children }: PersonProviderProps) => (
  <PersonContext value={person}>{children}</PersonContext>
);

function usePerson(): Person {
  const person = useContext(PersonContext);
  if (!person) throw new Error('A profile needs somebody signed in');
  return person;
}

export const useProfileStore = (): ProfileStore => usePerson().person;
export const useBodyWeightStore = (): BodyWeight => usePerson().bodyWeight;

/** Null before the first pull. */
export function useProfile(): Profile | null {
  const { person } = usePerson();
  return useSyncExternalStore(person.subscribe, person.view);
}

export function useCircumferences(): readonly Circumference[] {
  const store = useBodyWeightStore();
  return useSyncExternalStore(store.subscribe, store.circumferences);
}

export function useBodyWeight(): readonly Measurement[] {
  const { bodyWeight } = usePerson();
  return useSyncExternalStore(bodyWeight.subscribe, bodyWeight.all);
}

export const useBodyPhotoStore = (): BodyPhotoStore => usePerson().bodyPhotos;

/** The oldest first. */
export function useBodyPhotos(): readonly BodyPhoto[] {
  const { bodyPhotos } = usePerson();
  return useSyncExternalStore(bodyPhotos.subscribe, bodyPhotos.all);
}
