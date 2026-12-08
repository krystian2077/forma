/**
 * Named after what happened, not after how it feels: the pattern is the adapter's job.
 * `setSaved`, `record`, `restEnd` and `workoutEnd` belong to a workout only (docs/10);
 * everything else that finishes well says `success`.
 */
export interface Haptics {
  press(): void;
  selection(): void;
  setSaved(): void;
  record(): void;
  restEnd(): void;
  workoutEnd(): void;
  /** A change outside a workout went through: a plan taken, a form saved, a proposal accepted. */
  success(): void;
  /** A timer the user started outside a workout ran out (the kitchen timer). */
  timerEnd(): void;
  error(): void;
}
