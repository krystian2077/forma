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
  readonly facts: () => Facts;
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
    this.cached = proposalsFrom(facts(), isOpen);
    return this.cached;
  };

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
      if (undo && proposal.kind !== 'progression') plan.bringBack(proposal.itemId, undo);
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
