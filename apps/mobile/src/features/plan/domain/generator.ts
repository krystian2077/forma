import { knownOf, repsOf, restOf, setsOf, toRuled, type Draft, type Week } from './planDraft';
import { corrected } from './planRepair';
import type {
  GeneratedDay,
  GeneratedPlan,
  Limit,
  Minutes,
  PlanRequest,
  PoolExercise,
} from './planRequest';
import { violations } from './planRules';
import { FIVE_FOR_GLUTES, SLOTS, SPLITS, WEEKDAYS, type Slot } from './planTemplates';

const BODY = 'bodyweight';
const ALLOWED_TYPES = ['weight_reps', 'reps_only', 'bodyweight'];

/** docs/09 §6.1: what a person with a limit should not be given. */
const AVOIDED: Readonly<Record<Limit, (one: PoolExercise) => boolean>> = {
  // Deep knee bending under load, landings and the reverse Nordic.
  knees: ({ key }) => /squat|lunge|step_up|step_down|jump|burpee|stair|reverse_nordic/.test(key),
  // Hinges and an unsupported bent-over back, whatever the equipment (audit 2.12).
  back: ({ key, equipment }) =>
    (equipment === 'barbell' && /row|squat/.test(key)) ||
    /deadlift|rdl|good_morning|rack_pull|swing|pendlay|t_bar_row|bent_over|smith_squat/.test(key),
  // Pressing overhead and dips, on any machine.
  shoulders: ({ key }) =>
    /overhead_press|shoulder_press|arnold|viking|seated_barbell_press|standing_dumbbell_press|landmine_press|upright_row|pike_push_up|dip/.test(
      key,
    ),
};

const COUNTS: Readonly<Record<Minutes, number>> = { 45: 4, 60: 5, 90: 6 };

/** Body weight, but on a bar or parallel bars, which a home without equipment may not have. */
const NEEDS_BARS = /pull_up|chin_up|^dip$|hanging|inverted_row|toes_to_bar/;

const isAllowed = (one: PoolExercise, { equipment, limits }: PlanRequest): boolean =>
  one.level !== 'advanced' &&
  (equipment.length > 0 || !NEEDS_BARS.test(one.key)) &&
  ALLOWED_TYPES.includes(one.setType) &&
  one.primaryMuscles.length > 0 &&
  (one.equipment === BODY || equipment.includes(one.equipment)) &&
  !limits.some((limit) => AVOIDED[limit](one));

/** A body weight alone is the last choice where there is something to lift. */
function byUse(hasMore: boolean) {
  const weight = (one: PoolExercise) =>
    one.popularity - (hasMore && one.equipment === BODY ? 40 : 0);
  return (a: PoolExercise, b: PoolExercise): number =>
    weight(b) - weight(a) || (a.key < b.key ? -1 : 1);
}

const trains = ({ primaryMuscles: [main] }: PoolExercise, slot: Slot): boolean =>
  main !== undefined && slot.includes(main);

/** Another variant on another day, as long as there is one. */
function pick(fitting: readonly PoolExercise[], week: Week, day: Draft) {
  const isIn = (draft: Draft, one: PoolExercise) =>
    draft.items.some(({ exercise }) => exercise.key === one.key);
  const uses = (one: PoolExercise) => week.filter((draft) => isIn(draft, one)).length;
  return fitting.filter((one) => !isIn(day, one)).sort((a, b) => uses(a) - uses(b))[0];
}

function firstDraft(pool: readonly PoolExercise[], request: PlanRequest): Week {
  const { days, minutes, priority } = request;
  const kinds = days === 5 && priority.includes('glutes') ? FIVE_FOR_GLUTES : SPLITS[days];
  return kinds.reduce<Week>((week, kind) => {
    const day = SLOTS[kind].slice(0, COUNTS[minutes]).reduce<Draft>(
      (draft, slot) => {
        const exercise = pick(
          pool.filter((one) => trains(one, slot)),
          week,
          draft,
        );
        if (!exercise) return draft;
        return { kind, items: [...draft.items, { exercise, sets: setsOf(exercise, request) }] };
      },
      { kind, items: [] },
    );
    return [...week, day];
  }, []);
}

/** Compound exercises first, while one is fresh. */
const inOrder = (items: Draft['items']): Draft['items'] => [
  ...items.filter(({ exercise }) => exercise.isCompound),
  ...items.filter(({ exercise }) => !exercise.isCompound),
];

function letterOf(week: Week, index: number): string {
  const kind = week[index]?.kind;
  const same = week.map((day, at) => ({ ...day, at })).filter((day) => day.kind === kind);
  const place = same.findIndex(({ at }) => at === index);
  return same.length > 1 ? String.fromCharCode('A'.charCodeAt(0) + place) : '';
}

/** The same request gives the same plan. */
export function generatePlan(
  exercises: readonly PoolExercise[],
  request: PlanRequest,
): GeneratedPlan {
  const pool = exercises
    .filter((one) => isAllowed(one, request))
    .sort(byUse(request.equipment.length > 0));
  const week = corrected(firstDraft(pool, request), pool, request);
  const days = week.map(({ kind, items }, index): GeneratedDay => ({
    key: `day_${index + 1}`,
    kind,
    letter: letterOf(week, index),
    weekday: WEEKDAYS[request.days][index] ?? 1,
    items: inOrder(items).map(({ exercise, sets }) => ({
      exercise: exercise.key,
      sets,
      reps: repsOf(exercise, request.goal),
      restS: restOf(exercise, request.goal),
    })),
  }));
  return { days, broken: violations(toRuled(week, request), knownOf(pool)) };
}
