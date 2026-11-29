/** Crash reports carry where something broke, never what the person was doing (docs/12). */
export interface ErrorReporter {
  report(error: unknown): void;
}
