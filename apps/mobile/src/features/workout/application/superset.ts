import { isDone, type ExerciseState } from './exerciseState';
import type { Running } from './running';

interface Member {
  readonly index: number;
  readonly state: ExerciseState;
}

/** Neighbours with the same mark; one exercise alone is no superset. */
function membersOf({ states }: Running, index: number): readonly Member[] {
  const mark = states[index]?.exercise.superset;
  if (!mark) return [];
  const isIn = (place: number) => states[place]?.exercise.superset === mark;
  let first = index;
  while (isIn(first - 1)) first -= 1;
  let last = index;
  while (isIn(last + 1)) last += 1;
  const members = states
    .slice(first, last + 1)
    .map((state, offset) => ({ index: first + offset, state }));
  return members.length > 1 ? members : [];
}

/** Sets that count: a warm-up is nobody's round. */
const doneIn = ({ state }: Member): number =>
  state.exercise.saved.filter(({ isWarmup }) => !isWarmup).length;

const least = (members: readonly Member[]): Member | null =>
  members
    .filter(({ state }) => !isDone(state))
    .reduce<Member | null>(
      (found, one) => (found && doneIn(found) <= doneIn(one) ? found : one),
      null,
    );

/** Whose turn it is now; null when it stays, or outside of a superset. */
function turnAfter(running: Running): number | null {
  const next = least(membersOf(running, running.index));
  return next && next.index !== running.index ? next.index : null;
}

/** The round goes on: somebody in the superset has done fewer sets than this exercise. */
function isRoundOpen(running: Running): boolean {
  const members = membersOf(running, running.index);
  const here = members.find(({ index }) => index === running.index);
  const next = least(members);
  return here !== undefined && next !== null && doneIn(next) < doneIn(here);
}

/** What a saved set means for the superset. */
export function roundAfter(running: Running | null, isWarmup: boolean) {
  if (!running || isWarmup) return { turn: null, isRoundOpen: false };
  return { turn: turnAfter(running), isRoundOpen: isRoundOpen(running) };
}

export interface SupersetView {
  readonly mark: string;
  readonly round: number;
  readonly rounds: number;
  readonly members: readonly {
    readonly index: number;
    readonly label: string;
    readonly name: string;
    readonly done: number;
    readonly isHere: boolean;
  }[];
}

export function supersetOf(running: Running): SupersetView | null {
  const members = membersOf(running, running.index);
  const mark = members[0]?.state.exercise.superset;
  if (!mark) return null;
  const rounds = Math.max(
    ...members.map(({ state }) => Math.max(1, state.exercise.plannedSets + state.progress.extra)),
  );
  // Who is done, or left out, does not hold the others back.
  const going = members.filter(({ state }) => !isDone(state));
  const started = Math.min(...(going.length > 0 ? going : members).map(doneIn)) + 1;
  return {
    mark,
    round: Math.min(rounds, started),
    rounds,
    members: members.map((member, place) => ({
      index: member.index,
      label: `${mark}${place + 1}`,
      name: member.state.exercise.name,
      done: doneIn(member),
      isHere: member.index === running.index,
    })),
  };
}
