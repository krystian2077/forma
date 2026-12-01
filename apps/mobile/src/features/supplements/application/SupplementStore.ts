import type { IsoWeekday } from '@/core/domain/LocalDate';

import type { Supplement, SupplementForm, Taken } from '../domain/supplement';

export interface SupplementRepository {
  all(): readonly Supplement[];
  /** Since that day. */
  taken(since: string): readonly Taken[];
  add(form: SupplementForm): void;
  change(id: string, change: Partial<SupplementForm>): void;
  remove(id: string): void;
  take(id: string, date: string): void;
  untake(id: string, date: string): void;
  /** Everything inside happens, or nothing. */
  atomically(work: () => void): void;
  subscribe(listener: () => void): () => void;
}

interface Dependencies {
  readonly repository: SupplementRepository;
  /** The first day worth reading. */
  readonly since: () => string;
  /** Days of the plan. */
  readonly training: () => readonly IsoWeekday[];
}

export interface Cabinet {
  readonly supplements: readonly Supplement[];
  readonly taken: readonly Taken[];
  readonly training: readonly IsoWeekday[];
}

/** What is taken and when. Read again only after something changed. */
export class SupplementStore {
  private cached: Cabinet | null = null;
  /** Ticked while the package was empty: nothing to put back. */
  private readonly fromNothing = new Set<string>();
  private readonly listeners = new Set<() => void>();

  constructor(private readonly deps: Dependencies) {
    deps.repository.subscribe(this.refresh);
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  /** The plan changed as well. */
  readonly refresh = (): void => {
    this.cached = null;
    this.listeners.forEach((listener) => listener());
  };

  readonly view = (): Cabinet => {
    const { repository, since, training } = this.deps;
    this.cached ??= {
      supplements: repository.all(),
      taken: repository.taken(since()),
      training: training(),
    };
    return this.cached;
  };

  /** Taken, or not taken after all. The package knows. */
  toggle(id: string, date: string): boolean {
    const { repository } = this.deps;
    const { supplements, taken } = this.view();
    const supplement = supplements.find((one) => one.id === id);
    if (!supplement) return false;
    const was = taken.some((one) => one.supplementId === id && one.date === date);
    const { left } = supplement;
    repository.atomically(() => {
      if (was) repository.untake(id, date);
      else repository.take(id, date);
      if (left !== null) repository.change(id, { left: this.leftAfter(supplement, was) });
    });
    return !was;
  }

  private leftAfter({ id, left }: Supplement, was: boolean): number {
    const now = left ?? 0;
    if (was) return this.fromNothing.delete(id) ? now : now + 1;
    if (now === 0) this.fromNothing.add(id);
    return Math.max(0, now - 1);
  }

  save(id: string | null, form: SupplementForm): void {
    const whole = { ...form, name: form.name.trim(), note: form.note.trim() };
    if (id) this.deps.repository.change(id, whole);
    else this.deps.repository.add(whole);
  }

  readonly change = (id: string, change: Partial<SupplementForm>): void =>
    this.deps.repository.change(id, change);

  readonly remove = (id: string): void => this.deps.repository.remove(id);
}
