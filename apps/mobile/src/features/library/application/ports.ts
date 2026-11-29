import type { Result } from '@/core/domain/Result';

import type { Exercise } from '../domain/Exercise';

export type ContentKind = 'exercises' | 'programs';

export interface ContentItem {
  readonly id: string;
  readonly isRetired: boolean;
  readonly data: Readonly<Record<string, unknown>>;
}

export interface ContentChanges {
  readonly version: number;
  readonly items: readonly ContentItem[];
}

export interface ContentGateway {
  versions(): Promise<Result<Readonly<Record<ContentKind, number>>, 'Unavailable'>>;
  changesSince(kind: ContentKind, version: number): Promise<Result<ContentChanges, 'Unavailable'>>;
}

export interface Bundle {
  readonly hash: string;
  items(kind: ContentKind): readonly Omit<ContentItem, 'isRetired'>[];
}

export interface ContentStore {
  version(kind: ContentKind): number;
  bundle(kind: ContentKind): string;
  /** The copy in the app: never replaces an item the phone has in the same or a newer version. */
  addBundled(kind: ContentKind, items: readonly Omit<ContentItem, 'isRetired'>[]): void;
  /** The server is always right. */
  apply(kind: ContentKind, items: readonly ContentItem[]): void;
  /** Only after everything before it was stored. */
  finishBundle(kind: ContentKind, hash: string): void;
  moveVersion(kind: ContentKind, version: number): void;
}

/** How the machine is set for this person, for example "Siedzisko 4". */
export interface ExerciseNotes {
  get(exerciseId: string): string;
  set(exerciseId: string, note: string): void;
  subscribe(listener: () => void): () => void;
}

export interface ExerciseCatalog {
  /** What can be chosen: without the withdrawn ones. */
  all(): readonly Exercise[];
  /** Also a withdrawn one, because history may point at it. */
  find(id: string): Exercise | null;
  /** What can be done instead, the best first. */
  substitutesOf(id: string): readonly Exercise[];
  subscribe(listener: () => void): () => void;
}
