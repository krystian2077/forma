import type { LocalDate } from '@/core/domain/LocalDate';

import type { ExerciseId } from '../domain/Session';
import { lighterValues } from '../domain/recovery';
import type { SetValues } from '../domain/setDraft';
import { NO_PROGRESS } from './exerciseState';
import type { ExercisePlan, WorkoutRepository } from './workout';
import { progressOf } from './workoutView';
import type { Running } from './running';

interface KeeperDependencies {
  readonly repository: Pick<WorkoutRepository, 'keepProgress'>;
  readonly defer: (work: () => void) => void;
}

/** Writes what is being typed. Several keys within one frame cost one write. */
export class ProgressKeeper {
  private isWaiting = false;

  constructor(
    private readonly deps: KeeperDependencies,
    private readonly current: () => Running | null,
  ) {}

  later(): void {
    if (this.isWaiting) return;
    this.isWaiting = true;
    this.deps.defer(() => this.write());
  }

  /** Before the workout is read again, and before the database closes. */
  flush(): void {
    this.write();
  }

  private write(): void {
    if (!this.isWaiting) return;
    this.isWaiting = false;
    const running = this.current();
    if (running) this.deps.repository.keepProgress(running.workout.id, progressOf(running));
  }
}

/** Cannot change during a workout, so it is read once per exercise and not at every key. */
export class LastValues {
  private readonly known = new Map<ExerciseId, SetValues | null>();
  private readonly everything = new Map<ExerciseId, readonly SetValues[]>();

  constructor(
    private readonly repository: Pick<WorkoutRepository, 'lastValues' | 'lastDay' | 'lastSets'>,
    /** How much lighter after a break. */
    private readonly percent: (lastDay: LocalDate | null) => number,
  ) {}

  readonly of = ({ exerciseId: id, gear }: Pick<ExercisePlan, 'exerciseId' | 'gear'>) => {
    const known = this.known.get(id);
    if (known !== undefined) return known;
    const last = this.repository.lastValues(id);
    const values = last && lighterValues(last, this.percent(this.repository.lastDay(id)), gear);
    this.known.set(id, values);
    return values;
  };

  /** Every working set of the latest finished workout of the exercise, in order. */
  readonly all = (id: ExerciseId): readonly SetValues[] => {
    const known = this.everything.get(id);
    if (known) return known;
    const sets = this.repository.lastSets(id);
    this.everything.set(id, sets);
    return sets;
  };

  forget(): void {
    this.known.clear();
    this.everything.clear();
  }
}

/** The workout as it was left, together with what was being typed. */
export function loadRunning(repository: WorkoutRepository): Running | null {
  const workout = repository.active();
  if (!workout || workout.exercises.length === 0) return null;
  const progress = repository.progress(workout.id);
  const states = workout.exercises.map((exercise) => ({
    exercise,
    progress: progress?.exercises[exercise.id] ?? NO_PROGRESS,
  }));
  return { workout, states, index: Math.min(progress?.current ?? 0, states.length - 1) };
}
