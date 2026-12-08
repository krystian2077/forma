import type { Result } from '@/core/domain/Result';

import type {
  CopiedDay,
  DescribedExercise,
  PlanSnapshot,
  ResolvedExercise,
  SharablePlan,
} from '../domain/snapshot';

export interface SharedLink {
  readonly token: string;
  /** What is sent and what the code shows: a page that opens Forma. */
  readonly url: string;
  /** In milliseconds. */
  readonly expiresAt: number;
}

export interface OpenedPlan {
  readonly snapshot: PlanSnapshot;
  readonly expiresAt: number;
}

/** Without a connection; too many links at once; anything else the server could not do. */
export type ShareError = 'Offline' | 'TooMany' | 'Unavailable';
/** Gone: expired, revoked or never there; the server does not say which. */
export type OpenError = 'Offline' | 'Gone' | 'Unavailable';

export interface SharingGateway {
  share(snapshot: PlanSnapshot): Promise<Result<SharedLink, ShareError>>;
  open(token: string): Promise<Result<OpenedPlan, OpenError>>;
}

/** The plan of this person, from where sharing stands. */
export interface SharingPlans {
  current(): SharablePlan | null;
  /** A copy goes to the archive: the plan in use stays as it is. */
  keep(name: string, days: readonly CopiedDay[]): void;
}

/** The library of this person, from where sharing stands. */
export interface SharingExercises {
  describe(exerciseId: string): DescribedExercise | null;
  /** By the key; an exercise of the sender's own by the same name, if there is one. */
  resolve(key: string | null, name: string): ResolvedExercise | null;
}
