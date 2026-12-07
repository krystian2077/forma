import type { Clock } from '@/core/application/Clock';

import { nudge } from '../domain/nudge';
import { digitsOf, emptyDraft, type DraftShape, type Load } from '../domain/setDraft';
import type { PrimaryResult } from './workoutContract';
import { changeDraft, patch, shapeIn, type ExerciseState } from './exerciseState';

const SECOND = 1000;

/** What is typed already stays, as far as the other kind of set has a place for it. */
export function changeLoad(state: ExerciseState, load: Load): ExerciseState {
  const before = shapeIn(state);
  if (before?.kind !== 'bodyweight' || before.load === load) return state;
  const next = patch(state, { load });
  const shape = shapeIn(next) as DraftShape;
  return changeDraft(next, (draft) => {
    const empty = emptyDraft(shape);
    const cells = Object.fromEntries(
      Object.keys(empty.cells).map((cell) => [cell, draft.cells[cell as keyof typeof cells] ?? '']),
    ) as typeof empty.cells;
    return { ...empty, cells };
  });
}

interface Access {
  readonly update: (change: (state: ExerciseState) => ExerciseState) => void;
  readonly state: () => ExerciseState | null;
  readonly primary: () => PrimaryResult;
}

/** What only some kinds of sets can do. */
export class SetKinds {
  constructor(
    private readonly clock: Clock,
    private readonly access: Access,
  ) {}

  readonly setLoad = (load: Load): void => this.access.update((state) => changeLoad(state, load));

  /** The moment is kept, not a counter: a sleeping app does not count. */
  readonly startTiming = (): void =>
    this.access.update((state) => patch(state, { timing: this.clock.now().getTime() }));

  /** The time that passed is the set. */
  stopTiming(): PrimaryResult {
    const start = this.access.state()?.progress.timing ?? null;
    if (start === null) return { kind: 'none' };
    const passed = Math.max(1, Math.round((this.clock.now().getTime() - start) / SECOND));
    this.access.update((state) => fillTime(patch(state, { timing: null }), passed));
    return this.access.primary();
  }

  /** ± on the field being typed. */
  readonly nudge = (by: 1 | -1): void =>
    this.access.update((state) =>
      changeDraft(state, (draft) => nudge(draft, by, state.exercise.gear)),
    );

  readonly forgetTiming = (): void => this.access.update((state) => patch(state, { timing: null }));
}

const LONGEST = 99 * 60 + 59;

/** Into the field one is in. */
function fillTime(state: ExerciseState, seconds: number): ExerciseState {
  const digits = digitsOf(Math.min(LONGEST, seconds));
  return changeDraft(state, (draft) => ({
    ...draft,
    cells: { ...draft.cells, [draft.active]: digits },
    isFresh: false,
  }));
}
