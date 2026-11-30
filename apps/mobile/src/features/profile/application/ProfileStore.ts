export type Goal = 'strength' | 'physique' | 'fitness';

export interface Profile {
  readonly name: string;
  readonly heightMm: number | null;
  readonly goal: Goal | null;
  /** Milliseconds; when the account was made. */
  readonly since: number;
  readonly onboardingStep: string;
}

export type ProfileChange = Partial<Omit<Profile, 'since'>>;

export interface ProfileRepository {
  /** Null until the first pull: what is not here must not be replaced on the server. */
  read(): Profile | null;
  write(change: ProfileChange): void;
  /** The row of this account; on every phone it has the same id. */
  create(name: string, since: number): void;
  subscribe(listener: () => void): () => void;
}

/** Kept in memory, because a screen may still ask while the account is being closed. */
export class ProfileStore {
  private current: Profile | null;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly repository: ProfileRepository) {
    this.current = repository.read();
    repository.subscribe(() => {
      this.current = repository.read();
      this.listeners.forEach((listener) => listener());
    });
  }

  readonly view = (): Profile | null => this.current;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  /**
   * Only after a whole pull: by then it is known that the server has none. Two phones that do this
   * at the same time write the same row.
   */
  ensure(name: string, since: number): void {
    if (!this.current) this.repository.create(name, since);
  }

  /** False before the profile has arrived. */
  change(change: ProfileChange): boolean {
    if (!this.current) return false;
    this.repository.write(change);
    return true;
  }
}
