import type {
  NewSession,
  SessionExercise,
  SessionId,
  SessionSummary,
  SetEntry,
} from '../domain/Session';

export interface SessionRepository {
  start(session: NewSession): void;
  addExercise(exercise: SessionExercise): void;
  /** Adds or corrects a set and brings the totals of its session up to date, all or nothing. */
  saveSet(entry: SetEntry): void;
  find(id: SessionId): SessionSummary | null;
  /** In the order of exercises, then of positions. */
  setsOf(id: SessionId): readonly SetEntry[];
}
