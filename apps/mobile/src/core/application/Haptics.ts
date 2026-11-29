/** Named after what happened, not after how it feels: the pattern is the adapter's job. */
export interface Haptics {
  press(): void;
  selection(): void;
  setSaved(): void;
  record(): void;
  restEnd(): void;
  workoutEnd(): void;
  error(): void;
}
