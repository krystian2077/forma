import { createId } from '@/core/domain/Id';
import { LocalDate } from '@/core/domain/LocalDate';

import type { SessionId } from '../domain/Session';
import type { Blueprint, WorkoutRepository } from './workout';
import type { WorkoutDependencies } from './workoutContract';

export type StartResult = 'Started' | 'AlreadyActive' | 'NothingToDo';

type Dependencies = Pick<WorkoutDependencies, 'repository' | 'clock' | 'ids' | 'hasSupersets'>;

const withoutSupersets = (blueprint: Blueprint): Blueprint => ({
  ...blueprint,
  exercises: blueprint.exercises.map((one) => ({ ...one, superset: null })),
});

/** A workout from whatever describes it. */
export function begin(
  { repository, clock, ids, hasSupersets }: Dependencies,
  read: (repository: WorkoutRepository) => Blueprint | null,
): StartResult {
  const blueprint = read(repository);
  if (!blueprint || blueprint.exercises.length === 0) return 'NothingToDo';
  const startedAt = clock.now();
  repository.start({
    id: createId(ids.next()),
    date: LocalDate.fromInstant(startedAt),
    startedAt,
    blueprint: hasSupersets?.() ? blueprint : withoutSupersets(blueprint),
    exerciseIds: blueprint.exercises.map(() => createId(ids.next())),
  });
  return 'Started';
}

/** False for an exercise nobody knows. */
export function append(deps: Dependencies, session: SessionId, exerciseId: string): boolean {
  const { repository, clock, ids } = deps;
  if (!repository.knows(exerciseId)) return false;
  const at = clock.now().getTime();
  repository.append(session, { id: createId(ids.next()), exerciseId, at });
  return true;
}
