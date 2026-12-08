import { LocalDate } from '@/core/domain/LocalDate';

import { isLighterNow, lighterWeekAfter, type LighterWeek } from '../domain/deload';
import { covers, isAbout, proposalsFrom, type Facts, type Proposal } from '../domain/rules';

export type Status = 'accepted' | 'dismissed' | 'snoozed';

/** What a person answered. Proposals themselves are never stored: they follow from the facts. */
export interface Answer {
  readonly id: string;
  readonly proposal: Proposal;
  readonly status: Status;
  readonly at: number;
  /** Enough to bring back what the plan was like. */
  readonly undo: Readonly<Record<string, unknown>> | null;
}

export interface ProposalRepository {
  all(): readonly Answer[];
  keep(answer: Omit<Answer, 'id'>): void;
  remove(id: string): void;
  subscribe(listener: () => void): () => void;
}

/** The plan, from where proposals stand. Null when the place is gone. */
export interface PlanAccess {
  addSets(itemId: string, by: number): Answer['undo'];
  replace(itemId: string, exerciseId: string): Answer['undo'];
  bringBack(itemId: string, undo: NonNullable<Answer['undo']>): void;
}

interface Dependencies {
  readonly repository: ProposalRepository;
  readonly plan: PlanAccess;
  /** What the plan and the history say; what was answered here the store knows itself. */
  readonly facts: () => Omit<Facts, 'sinceLighterWeek'>;
  /** When the exercise was done last at this place in the plan; null when never. */
  readonly lastDone: (itemId: string) => number | null;
  readonly now: () => number;
}

const SNOOZED_MS = 7 * 86_400_000;

/** Propositions to the plan: worked out when somebody looks, and never carried out by themselves. */
const DAY_MS = 86_400_000;

export class ProposalStore {
  private day = 0;
  private cached: readonly Proposal[] | null = null;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly deps: Dependencies) {
    deps.repository.subscribe(this.refresh);
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  /** The plan or the history changed. */
  readonly refresh = (): void => {
    this.cached = null;
    this.listeners.forEach((listener) => listener());
  };

  readonly open = (): readonly Proposal[] => {
    const { repository, facts, now } = this.deps;
    // Some of them come with time alone, so a new day is worked out anew.
    const day = Math.floor(now() / DAY_MS);
    if (this.cached && this.day === day) return this.cached;
    this.day = day;
    const answers = repository.all();
    const isOpen = ({ key }: Proposal) =>
      answers.every(
        ({ proposal, status, at }) =>
          !covers(proposal, key) || (status === 'snoozed' && now() - at >= SNOOZED_MS),
      );
    this.cached = proposalsFrom({ ...facts(), sinceLighterWeek: this.sinceLighterWeek() }, isOpen);
    return this.cached;
  };

  /** The accepted lighter week that is the newest; null when there is none. */
  lighterWeek(): LighterWeek | null {
    const accepted = this.acceptedDeload();
    return accepted ? lighterWeekAfter(this.dayOf(accepted.at)) : null;
  }

  /** Half of the sets this week, because the person said yes to it. */
  readonly isLighterWeek = (): boolean => isLighterNow(this.sinceLighterWeek());

  /** Back to the plan before the week is over: the answer becomes "no", so it is not asked again. */
  endLighterWeek(): void {
    const accepted = this.acceptedDeload();
    if (accepted) this.answer(accepted.proposal, 'dismissed', null);
  }

  private acceptedDeload() {
    return this.deps.repository
      .all()
      .filter(({ proposal, status }) => proposal.kind === 'deload' && status === 'accepted')
      .at(-1);
  }

  private sinceLighterWeek(): number | null {
    const week = this.lighterWeek();
    return week ? week.last.daysUntil(this.dayOf(this.deps.now())) : null;
  }

  private readonly dayOf = (ms: number): LocalDate => LocalDate.fromInstant(new Date(ms));

  /** False when the place in the plan is gone meanwhile. */
  accept(proposal: Proposal): boolean {
    const undo = this.carryOut(proposal);
    if (!undo) return false;
    this.answer(proposal, 'accepted', undo);
    return true;
  }

  readonly later = (proposal: Proposal): void => this.answer(proposal, 'snoozed', null);
  readonly dismiss = (proposal: Proposal): void => this.answer(proposal, 'dismissed', null);

  undo(key: string): void {
    const { repository, plan } = this.deps;
    const found = repository.all().filter(({ proposal }) => proposal.key === key);
    for (const { id, proposal, undo } of found) {
      const isPlanChange = proposal.kind !== 'progression' && proposal.kind !== 'deload';
      if (undo && isPlanChange) plan.bringBack(proposal.itemId, undo);
      repository.remove(id);
    }
    this.refresh();
  }

  /** An accepted weight is a goal until the exercise is done again at this place of the plan. */
  goal(itemId: string): number | null {
    const done = this.deps.lastDone(itemId) ?? 0;
    const accepted = this.deps.repository
      .all()
      .filter(
        ({ proposal, status, at }) =>
          proposal.kind === 'progression' &&
          isAbout(proposal, itemId) &&
          status === 'accepted' &&
          at > done,
      )
      .at(-1)?.proposal;
    return accepted?.kind === 'progression' ? accepted.grams : null;
  }

  private carryOut(proposal: Proposal): Answer['undo'] {
    const { plan } = this.deps;
    switch (proposal.kind) {
      // The plan holds no weights: accepting one makes it the goal of the next time.
      case 'progression':
        return {};
      // Nor does it know weeks: the week is the answer itself, and taking it back ends it.
      case 'deload':
        return {};
      case 'plateau':
      case 'swap':
        return plan.replace(proposal.itemId, proposal.to.id);
      case 'review':
        return plan.addSets(proposal.itemId, proposal.add);
    }
  }

  private answer(proposal: Proposal, status: Status, undo: Answer['undo']): void {
    const { repository, now } = this.deps;
    repository
      .all()
      .filter((one) => one.proposal.key === proposal.key)
      .forEach(({ id }) => repository.remove(id));
    repository.keep({ proposal, status, at: now(), undo });
    this.refresh();
  }
}
