import { createId } from '@/core/domain/Id';
import { LocalDate } from '@/core/domain/LocalDate';

import type { SessionId } from '../domain/Session';
import { halved } from '../domain/lighter';
import { shorter } from '../domain/shorter';
import { NO_PROGRESS } from './exerciseState';
import type { Blueprint, ExercisePlan, WorkoutRepository } from './workout';
import type { WorkoutDependencies } from './workoutContract';

export type StartResult = 'Started' | 'AlreadyActive' | 'NothingToDo';

type Dependencies = Pick<
  WorkoutDependencies,
  'repository' | 'clock' | 'ids' | 'hasSupersets' | 'restSetting' | 'isLighterWeek'
>;

const withoutSupersets = (blueprint: Blueprint): Blueprint => ({
  ...blueprint,
  exercises: blueprint.exercises.map((one) => ({ ...one, superset: null })),
});

/** The day of the plan made to fit into the time there is today. */
export function fitted(
  blueprint: Blueprint | null,
  { minutes, setting }: { readonly minutes: number | null; readonly setting: number },
): Blueprint | null {
  if (!blueprint || minutes === null) return blueprint;
  const kept = shorter(blueprint.exercises, { minutes, setting });
  const before = (one: ExercisePlan) =>
    blueprint.exercises.find(({ planItemId }) => planItemId === one.planItemId) ?? one;
  return {
    ...blueprint,
    exercises: kept.map((one) => ({ ...one, fewer: before(one).plannedSets - one.plannedSets })),
  };
}

/** The plan still says how many sets; a shorter day starts with fewer of them in its grid. */
function fewerSets(exercises: readonly ExercisePlan[], ids: readonly string[]) {
  return {
    current: 0,
    exercises: Object.fromEntries(
      ids.map((id, index) => [id, { ...NO_PROGRESS, extra: -(exercises[index]?.fewer ?? 0) }]),
    ),
  };
}

/** A lighter week: what the plan says, with half of its sets, and every weight the same. */
export function lighter(blueprint: Blueprint | null): Blueprint | null {
  if (!blueprint) return null;
  const exercises = blueprint.exercises.map((one) =>
    one.planItemId === null ? one : { ...one, plannedSets: halved(one.plannedSets) },
  );
  return { ...blueprint, exercises };
}

/** Fewer sets than the plan says, however many reasons there are for it. */
function againstPlan(planned: Blueprint | null, made: Blueprint | null): Blueprint | null {
  if (!planned || !made) return made;
  const exercises = made.exercises.map((one, index) => {
    const before =
      planned.exercises.find(({ planItemId }) => planItemId === one.planItemId) ??
      planned.exercises[index] ??
      one;
    return { ...one, fewer: before.plannedSets - one.plannedSets };
  });
  return { ...made, exercises };
}

/** What is to be done today: a lighter week first, then the time there is. */
function toDo(planned: Blueprint | null, deps: Dependencies, minutes: number | null) {
  const day = deps.isLighterWeek?.() ? lighter(planned) : planned;
  return againstPlan(planned, fitted(day, { minutes, setting: deps.restSetting?.() ?? -1 }));
}

/** A workout from whatever describes it. */
export function begin(
  deps: Dependencies,
  read: (repository: WorkoutRepository) => Blueprint | null,
  minutes: number | null = null,
): StartResult {
  const { repository, clock, ids, hasSupersets } = deps;
  const blueprint = toDo(read(repository), deps, minutes);
  if (!blueprint || blueprint.exercises.length === 0) return 'NothingToDo';
  const startedAt = clock.now();
  const id = createId<'Session'>(ids.next());
  const exerciseIds = blueprint.exercises.map(() => createId<'SessionExercise'>(ids.next()));
  repository.start({
    id,
    date: LocalDate.fromInstant(startedAt),
    startedAt,
    blueprint: hasSupersets?.() ? blueprint : withoutSupersets(blueprint),
    exerciseIds,
  });
  if (blueprint.exercises.some(({ fewer = 0 }) => fewer > 0))
    repository.keepProgress(id, fewerSets(blueprint.exercises, exerciseIds));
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
