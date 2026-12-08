import { stepDownFor, stepFor } from '@/core/domain/weightStep';

import { deloadOf, isLighterNow, type Deload } from './deload';

/** One workout of an exercise, as far as the rules are concerned. */
export interface Session {
  /** Days before today. */
  readonly daysAgo: number;
  readonly date: string;
  /** The best estimated repetition; zero when nothing can be said. */
  readonly max: number;
  readonly grams: number;
  readonly totalReps: number;
}

export interface Planned {
  readonly itemId: string;
  readonly exerciseId: string;
  readonly name: string;
  readonly dayName: string;
  readonly sets: number;
  readonly part: string | null;
  /** The code of the library (`barbell`, `dumbbell`…): what a step of weight is. */
  readonly equipment: string;
  /** Workouts of this place in the plan, and of the exercise done at no other place. The oldest first. */
  readonly sessions: readonly Session[];
  /** "3 × 12 in every set" the last time; null when it was not. */
  readonly ready: { readonly sets: number; readonly reps: number } | null;
  /** Lifted besides the weight the last time: the body under added weight; zero otherwise. */
  readonly body: number;
  /** The fewest repetitions of a set the last time; null when not every set had one weight. */
  readonly leastReps: number | null;
  /** The lower end of the range. */
  readonly fromReps: number | null;
  /** Twice in a row, with one weight and all the sets, not one set reached this; null otherwise. */
  readonly below: number | null;
}

export interface Facts {
  /** Just back after a break: the plan waits, and the weights are light on purpose. */
  readonly isReturning: boolean;
  readonly items: readonly Planned[];
  readonly planId: string;
  readonly planDays: number;
  /** Sets a week of every part of the body. */
  readonly load: readonly { readonly part: string; readonly sets: number }[];
  /** "Only today", more than once. */
  readonly swaps: readonly {
    readonly from: string;
    /** The place in the plan where it happened most often. */
    readonly itemId: string | null;
    readonly to: { readonly id: string; readonly name: string };
    readonly times: number;
  }[];
  /** Days since the last day of the last lighter week; zero or less while it lasts or waits. */
  readonly sinceLighterWeek: number | null;
}

interface Base {
  /** The same proposal has the same key every time it is worked out. */
  readonly key: string;
  readonly itemId: string;
  readonly exerciseId: string;
  readonly name: string;
}

/** A proposal about one place in the plan. */
export type ItemProposal =
  | (Base & {
      readonly kind: 'progression';
      readonly grams: number;
      readonly sets: number;
      readonly reps: number;
      /** Missing in answers of older versions, which knew only the way up. */
      readonly why?: 'top' | 'earned' | 'below';
      /** The exercise is at more than one place of the plan, and this card is for one of them. */
      readonly dayName?: string;
      /** Other places of the exercise going the same way to the same weight: one card for all. */
      readonly also?: readonly { readonly itemId: string; readonly key: string }[];
    })
  | (Base & {
      /** A plateau is no longer proposed: it could not tell progress from standing still. Answers given before stay. */
      readonly kind: 'plateau' | 'swap';
      readonly to: { readonly id: string; readonly name: string };
    })
  | (Base & {
      readonly kind: 'review';
      readonly part: string;
      readonly partSets: number;
      readonly dayName: string;
      readonly add: number;
    });

export type Proposal = ItemProposal | Deload;

/** What comes after this weight (docs/09 §4). */
export const nextGrams = (grams: number, equipment: string): number =>
  grams + stepFor(equipment, grams);

/** A bigger step than that has to be earned with repetitions first (docs/22 §3). */
const LARGEST_STEP = 1.1;

/** What goes down goes down by a tenth, but by one step at least. */
const LOWER = 0.9;
const REPS_SCALE = 30;

function lowerGrams(grams: number, equipment: string): number {
  const step = stepDownFor(equipment, grams);
  return Math.min(grams - step, Math.ceil((grams * LOWER) / step) * step);
}

/** One decision for one exercise (docs/22 §3): up, down, or nothing to say. */
/** Epley: as many repetitions as that strength gives with another weight. */
const repsAt = (grams: number, reps: number, other: number): number =>
  REPS_SCALE * ((grams * (1 + reps / REPS_SCALE)) / other - 1);

/**
 * A big step is earned when the repetitions of the last time would still reach the range. With
 * added weight the body is lifted too: +2,5 kg on a 10 kg belt is not a quarter more.
 */
const isEarned = ({ leastReps, fromReps, body }: Planned, grams: number, up: number): boolean =>
  leastReps !== null && fromReps !== null && repsAt(grams + body, leastReps, up + body) >= fromReps;

function next(item: Planned, grams: number) {
  const { ready, below, sets, equipment, body } = item;
  if (ready) {
    const up = nextGrams(grams, equipment);
    const isSmall = up + body <= (grams + body) * LARGEST_STEP;
    if (!isSmall && !isEarned(item, grams, up)) return null;
    return { ...ready, grams: up, why: isSmall ? ('top' as const) : ('earned' as const) };
  }
  const down = lowerGrams(grams, equipment);
  if (below === null || down <= 0) return null;
  return { sets, reps: below, grams: down, why: 'below' as const };
}

/** An exercise not done for four weeks says nothing about today's strength. */
const FRESH_DAYS = 28;

function progression(item: Planned): ItemProposal[] {
  const last = item.sessions.at(-1);
  const isFresh = last !== undefined && last.daysAgo <= FRESH_DAYS;
  const decision = last && isFresh && last.grams > 0 ? next(item, last.grams) : null;
  if (!last || !decision) return [];
  const { itemId, exerciseId, name } = item;
  const key = `progression:${itemId}:${last.date}`;
  return [{ kind: 'progression', key, itemId, exerciseId, name, ...decision }];
}

const TIMES = 3;

function swap(
  { from, itemId, to, times }: Facts['swaps'][number],
  items: readonly Planned[],
): ItemProposal[] {
  const places = items.filter(({ exerciseId }) => exerciseId === from);
  const item = places.find((one) => one.itemId === itemId) ?? places[0];
  if (!item || times < TIMES || items.some(({ exerciseId }) => exerciseId === to.id)) return [];
  const key = `swap:${from}:${to.id}`;
  return [{ kind: 'swap', key, itemId: item.itemId, exerciseId: from, name: item.name, to }];
}

const BLOCK_DAYS = 42;
const ENOUGH_SETS = 10;
const ADDED = 2;
const MOST_SETS = 5;

/** Every six weeks: the part that gets the least, and where to give it more. */
const ACTIVE_DAYS = 21;

function review({ items, planId, planDays, load }: Facts): ItemProposal[] {
  const block = Math.floor(planDays / BLOCK_DAYS);
  // A plan nobody trains with lately needs a workout, not more sets.
  const isTrained = items.some(({ sessions }) =>
    sessions.some(({ daysAgo }) => daysAgo <= ACTIVE_DAYS),
  );
  if (block === 0 || !isTrained) return [];
  const weak = load
    .filter(({ sets }) => sets > 0 && sets < ENOUGH_SETS)
    .sort((a, b) => a.sets - b.sets);
  for (const { part, sets } of weak) {
    const item = items.find((one) => one.part === part && one.sets + ADDED <= MOST_SETS);
    if (!item) continue;
    const { itemId, exerciseId, name, dayName } = item;
    const key = `review:${planId}:${block}`;
    const base = { key, itemId, exerciseId, name };
    return [{ ...base, kind: 'review', part, partSets: sets, dayName, add: ADDED }];
  }
  return [];
}

const isUp = (proposal: ItemProposal): boolean =>
  proposal.kind === 'progression' && proposal.why !== 'below';

/** Two places of one exercise going the same way to the same weight: one card says it. */
const isSameWay = (one: ItemProposal, other: ItemProposal): boolean =>
  one.kind === 'progression' &&
  other.kind === 'progression' &&
  one.exerciseId === other.exerciseId &&
  isUp(one) === isUp(other) &&
  one.grams === other.grams;

/**
 * One place in the plan, one proposal: two about the same thing would contradict each other. An
 * exercise that gets more weight somewhere is not replaced elsewhere at the same time.
 */
function arbitrate(candidates: readonly ItemProposal[], items: readonly Planned[]): ItemProposal[] {
  const chosen: ItemProposal[] = [];
  for (const candidate of candidates) {
    if (chosen.some(({ itemId }) => itemId === candidate.itemId)) continue;
    const isReplaced = candidate.kind === 'swap' || candidate.kind === 'plateau';
    const isGrowing = chosen.some(
      (one) => one.kind === 'progression' && one.exerciseId === candidate.exerciseId,
    );
    if (isReplaced && isGrowing) continue;
    const same = chosen.findIndex((one) => isSameWay(one, candidate));
    const found = chosen[same];
    if (found) chosen[same] = merged(found, candidate);
    else chosen.push(candidate);
  }
  return chosen.map((one) => withDay(one, items));
}

/** One card for two places: an answer to it is about both. */
function merged(card: ItemProposal, other: ItemProposal): ItemProposal {
  if (card.kind !== 'progression') return card;
  const { dayName: _day, ...rest } = card;
  return { ...rest, also: [...(card.also ?? []), { itemId: other.itemId, key: other.key }] };
}

/** A card for one of two places of an exercise says which day it is about. */
function withDay(proposal: ItemProposal, items: readonly Planned[]): ItemProposal {
  if (proposal.kind !== 'progression' || proposal.also) return proposal;
  const places = items.filter(({ exerciseId }) => exerciseId === proposal.exerciseId);
  const day = places.find(({ itemId }) => itemId === proposal.itemId)?.dayName;
  return places.length > 1 && day !== undefined ? { ...proposal, dayName: day } : proposal;
}

const OLD_PROGRESSION = /^progression:([^:]+):(.+)$/;

/**
 * Before 7.12.2026 a weight was proposed for an exercise, not for a place in the plan. An answer
 * of then gets the key it would have now, so that what was put off does not come back.
 */
export function upgradeKey(proposal: Proposal): Proposal {
  const match = OLD_PROGRESSION.exec(proposal.key);
  if (proposal.kind !== 'progression' || match?.[1] !== proposal.exerciseId) return proposal;
  return { ...proposal, key: `progression:${proposal.itemId}:${match[2] ?? ''}` };
}

/** Whether an answer to this proposal is an answer about that place too. */
export const covers = (proposal: Proposal, key: string): boolean =>
  proposal.key === key ||
  (proposal.kind === 'progression' && (proposal.also ?? []).some((one) => one.key === key));

/** Whether this proposal is about that place in the plan. */
export const isAbout = (proposal: Proposal, itemId: string): boolean =>
  (proposal.kind !== 'deload' && proposal.itemId === itemId) ||
  (proposal.kind === 'progression' && (proposal.also ?? []).some((one) => one.itemId === itemId));

/** Everything worth proposing today, in the order of importance. */
/** `isOpen`: one already answered must not hide another about the same place. */
export function proposalsFrom(
  facts: Facts,
  isOpen: (proposal: Proposal) => boolean = () => true,
): readonly Proposal[] {
  // One mode at a time (R-143): after a break and in a lighter week the plan waits.
  if (facts.isReturning || isLighterNow(facts.sinceLighterWeek)) return [];
  const candidates: ItemProposal[] = [
    ...facts.items.flatMap(progression),
    ...facts.swaps.flatMap((one) => swap(one, facts.items)),
    ...review(facts),
  ];
  const lighter = deloadOf(facts).filter(isOpen);
  return [...lighter, ...arbitrate(candidates.filter(isOpen), facts.items)];
}
