export type Stage = 'loading' | 'onboarding' | 'app';

interface Source {
  subscribe(listener: () => void): () => void;
}

interface ArrivalDependencies {
  /** Is there anything that only somebody who was here before would have? */
  readonly isEmpty: () => boolean;
  /** Null before the first pull. */
  readonly onboardingStep: () => string | null;
  /** The first synchronization of this launch neither ended nor failed yet. */
  readonly isPulling: () => boolean;
  readonly sources: readonly Source[];
}

export const LAST_STEP = 'done';

/**
 * Where a person who signed in belongs. Somebody new is asked a few things first; whoever has a
 * plan or a workout never sees that, on no phone. Once inside there is no way back, so nothing is
 * watched any longer.
 */
export class Arrival {
  private stage: Stage;
  private readonly stops: (() => void)[];
  private readonly listeners = new Set<() => void>();

  constructor(private readonly deps: ArrivalDependencies) {
    this.stage = this.decide();
    this.stops =
      this.stage === 'app' ? [] : deps.sources.map((source) => source.subscribe(this.look));
  }

  readonly current = (): Stage => this.stage;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  close(): void {
    this.stops.splice(0).forEach((stop) => stop());
  }

  private readonly look = (): void => {
    const next = this.decide();
    if (next === this.stage) return;
    this.stage = next;
    if (next === 'app') this.close();
    this.listeners.forEach((listener) => listener());
  };

  private decide(): Stage {
    const { isEmpty, onboardingStep, isPulling } = this.deps;
    if (!isEmpty()) return 'app';
    const step = onboardingStep();
    if (step !== null) return step === LAST_STEP ? 'app' : 'onboarding';
    // Without a connection nobody has to wait: the app works, the questions come later.
    return isPulling() ? 'loading' : 'app';
  }
}
