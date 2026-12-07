import type { Reserve } from '@/core/domain/Reserve';
import type { LocalDate } from '@/core/domain/LocalDate';

import type { FinishedSession, PlannedDay } from '../domain/overview';
import type { ExerciseId, SessionExerciseId, SessionId, SetId } from '../domain/Session';
import type { DraftShape, Load, SetDraft, SetValues, Side } from '../domain/setDraft';
import type { SavedSet, Slot } from '../domain/setGrid';

export interface StoredSet extends SavedSet {
  readonly ids: Readonly<Partial<Record<Side, SetId>>>;
  readonly completedAt: Date;
  /** Repetitions left after it; asked only of those who want it. */
  readonly reserve?: Reserve | null;
}

/** An exercise as the plan and the library describe it. */
export interface ExercisePlan {
  readonly exerciseId: ExerciseId;
  readonly planItemId: string | null;
  readonly name: string;
  /** As people read it: „sztanga”, „hantle (para)”. */
  readonly equipment: string;
  /** The code of the library (`dumbbell`, `kettlebell`…): what a step of weight is. */
  readonly gear: string;
  readonly plannedSets: number;
  readonly reps: readonly [number, number] | null;
  /** How long a set takes; null when it is not measured by time. */
  readonly seconds: number | null;
  /** Shared by the exercises done in turns. */
  readonly superset: string | null;
  /** Seconds between sets; null when the plan does not say. */
  readonly rest: number | null;
  /** Sets the plan has and a shorter day leaves out. */
  readonly fewer?: number;
  /** What the kilograms are: of one dumbbell, or with the bar; null when obvious. */
  readonly loadBasis?: 'perHand' | 'withBar' | null;
  /** Moves more than one joint, so it needs a longer rest. */
  readonly isCompound: boolean;
  /** Null for a kind of set this version does not know. */
  readonly shape: DraftShape | null;
  readonly setType: 'weight_reps' | 'reps_only' | 'bodyweight' | 'time' | 'cardio';
}

export interface WorkoutExercise extends ExercisePlan {
  readonly id: SessionExerciseId;
  readonly isSkipped: boolean;
  readonly saved: readonly StoredSet[];
}

export interface Workout {
  readonly id: SessionId;
  readonly name: string;
  readonly startedAt: Date;
  readonly exercises: readonly WorkoutExercise[];
}

export interface Blueprint {
  /** Null for a workout that is in no plan. */
  readonly planDayId: string | null;
  readonly name: string;
  readonly exercises: readonly ExercisePlan[];
}

export interface NewWorkout {
  readonly id: SessionId;
  readonly date: LocalDate;
  readonly startedAt: Date;
  readonly blueprint: Blueprint;
  readonly exerciseIds: readonly SessionExerciseId[];
}

export interface Appended {
  readonly id: SessionExerciseId;
  readonly exerciseId: string;
  readonly at: number;
}

/** What is not saved yet, kept on this phone only. */
export interface ExerciseProgress {
  readonly extra: number;
  readonly openWarmups: number;
  readonly editing: Slot | null;
  readonly draft: SetDraft | null;
  /** Apart, so that a correction does not lose what was typed for the next set. */
  readonly editDraft: SetDraft | null;
  /** Chosen for the next sets of the body weight; until then as the last one. */
  readonly load?: Load | null;
  /** When the set being timed began. */
  readonly timing?: number | null;
}

export interface Progress {
  readonly current: number;
  readonly exercises: Readonly<Record<string, ExerciseProgress>>;
}

export interface WorkoutRepository {
  /** All writes inside happen, or none. */
  atomically(work: () => void): void;
  /** Null when the day is gone or empty. */
  blueprint(planDayId: string): Blueprint | null;
  /** Of exercises chosen by hand; the unknown ones are left out. */
  freeBlueprint(name: string, exerciseIds: readonly string[]): Blueprint;
  start(workout: NewWorkout): void;
  /** At the end of the running workout. */
  append(session: SessionId, exercise: Appended): void;
  /** The latest one, should two phones have started one each. */
  active(): Workout | null;
  /** Writes the set with the totals of its session, all or nothing. */
  saveSet(exercise: SessionExerciseId, set: StoredSet): void;
  deleteSet(exercise: SessionExerciseId, set: StoredSet): void;
  setSkipped(exercise: SessionExerciseId, isSkipped: boolean): void;
  knows(exerciseId: string): boolean;
  swap(exercise: SessionExerciseId, exerciseId: string): void;
  /** Also ends the local progress of the workout. */
  close(id: SessionId, status: 'finished' | 'discarded', at: Date): void;
  /** The first working set of the exercise in its latest finished workout. */
  lastValues(exercise: ExerciseId): SetValues | null;
  /** The day of that workout. */
  lastDay(exercise: ExerciseId): LocalDate | null;
  /** Its working sets, in order. */
  lastSets(exercise: ExerciseId): readonly SetValues[];
  progress(id: SessionId): Progress | null;
  keepProgress(id: SessionId, progress: Progress): void;
  plannedDays(): readonly PlannedDay[];
  finishedSessions(): readonly FinishedSession[];
}
