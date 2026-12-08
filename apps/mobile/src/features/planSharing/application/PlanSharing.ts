import type { Clock } from '@/core/application/Clock';
import type { IdGenerator } from '@/core/application/IdGenerator';
import { err, ok, type Result } from '@/core/domain/Result';

import { isShareToken } from '../domain/shareLink';
import { copyOf, toSnapshot, type PlanSnapshot } from '../domain/snapshot';
import type {
  OpenedPlan,
  OpenError,
  ShareError,
  SharedLink,
  SharingExercises,
  SharingGateway,
  SharingPlans,
} from './ports';

export interface PlanSharingDependencies {
  readonly plans: SharingPlans;
  readonly exercises: SharingExercises;
  readonly gateway: SharingGateway;
  readonly ids: IdGenerator;
  readonly clock: Clock;
}

/** Sending a plan as a link, and keeping a copy of one that was sent. */
export class PlanSharing {
  /** The same plan opened twice gets the same link, instead of a new one on the server. */
  private readonly links = new Map<string, SharedLink>();

  constructor(private readonly deps: PlanSharingDependencies) {}

  /** Null without a day to share. */
  snapshot(): PlanSnapshot | null {
    const plan = this.deps.plans.current();
    return plan ? toSnapshot(plan, (id) => this.deps.exercises.describe(id)) : null;
  }

  async link(): Promise<Result<SharedLink, ShareError | 'NoPlan'>> {
    const snapshot = this.snapshot();
    if (!snapshot) return err('NoPlan');
    const key = JSON.stringify(snapshot);
    const known = this.links.get(key);
    if (known && known.expiresAt > this.deps.clock.now().getTime()) return ok(known);
    const made = await this.deps.gateway.share(snapshot);
    if (made.ok) this.links.set(key, made.value);
    return made;
  }

  /** A token that cannot be one is gone without asking the server. */
  open(token: string): Promise<Result<OpenedPlan, OpenError>> {
    return isShareToken(token) ? this.deps.gateway.open(token) : Promise.resolve(err('Gone'));
  }

  /** How many exercises of a shared plan this library does not know, before anything is kept. */
  unknownIn(snapshot: PlanSnapshot): number {
    return this.copy(snapshot, () => '').skipped;
  }

  /** Into the archive, never in place of the plan in use. How many exercises were unknown. */
  keep(snapshot: PlanSnapshot): Result<{ readonly skipped: number }, 'NothingKnown'> {
    const copy = this.copy(snapshot, () => this.deps.ids.next());
    if (copy.days.length === 0) return err('NothingKnown');
    this.deps.plans.keep(snapshot.name, copy.days);
    return ok({ skipped: copy.skipped });
  }

  private copy(snapshot: PlanSnapshot, nextId: () => string) {
    const { exercises } = this.deps;
    return copyOf(snapshot, ({ baseKey, name }) => exercises.resolve(baseKey, name), nextId);
  }
}
