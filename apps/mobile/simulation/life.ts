import { eq } from 'drizzle-orm';

import { openAccountScope, type AccountScope } from '@/composition/AccountScope';
import { LocalDate } from '@/core/domain/LocalDate';
import { AuthSession } from '@/features/account';
import { createFakeGateway, createFakeStore, signedIn } from '@/features/account/testing/fakes';
import { exportCsv } from '@/features/history';
import { appBundle } from '@/features/library';
import { generatePlan } from '@/features/plan/domain/generator';
import { createFakePhotoFiles, createFakePicker } from '@/features/profile/testing/fakePhotos';
import {
  toRequest,
  EQUIPMENT,
  GROUPS,
  type EquipmentGroup,
} from '@/features/plan/presentation/forMe';
import { overviewOf } from '@/features/workout';
import { recoveryOf } from '@/features/workout/domain/recovery';
import { parseShift } from '@/features/workout/domain/shift';
import type { Key } from '@/features/workout/domain/setDraft';
import { MANIFESTS, RELEASED_STAGES } from '@/modules/registry';
import { Modules } from '@/modules/contract/Modules';
import { sessions, sets } from '@/platform/db/schema/training';
import { createTestDatabase } from '@/platform/db/testing/createTestDatabase';

import { luck, type Luck, type Traits } from './person';

const USER = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21';
const DAY = 86_400_000;
const MINUTE = 60_000;
const BUNDLE = appBundle();
const GEAR: Readonly<Record<Traits['gear'], readonly EquipmentGroup[]>> = {
  all: GROUPS,
  machines: ['machine', 'cable'],
  dumbbells: ['dumbbell'],
  bands: ['band'],
  none: [],
};

interface Typed {
  readonly exerciseId: string;
  readonly kg: number | null;
  readonly reps: number;
  readonly side: string;
}

export interface Report {
  readonly faults: { readonly rule: string; readonly detail: string; readonly week: number }[];
  readonly counts: Record<string, number>;
  readonly slowest: Record<string, number>;
}

/** Waits for promises that wait for nothing but each other. */
const settle = async () => {
  for (let turn = 0; turn < 6; turn += 1) await new Promise((resolve) => setImmediate(resolve));
};

/** One person and one phone, for some weeks. Everything goes through what the screens call. */
export async function live(traits: Traits, seed: number, weeks: number): Promise<Report> {
  const r = luck(seed);
  const report: Report = { faults: [], counts: {}, slowest: {} };
  const START = new Date(2026, 5, 1, traits.hour, 0).getTime();
  const START_DAY = LocalDate.fromInstant(new Date(START));
  let now = START;
  const week = () => Math.floor((now - START) / (7 * DAY));
  const fault = (rule: string, detail = '') => report.faults.push({ rule, detail, week: week() });
  const count = (what: string, by = 1) => {
    report.counts[what] = (report.counts[what] ?? 0) + by;
  };
  const timed = <T>(what: string, work: () => T): T => {
    const before = performance.now();
    const result = work();
    report.slowest[what] = Math.max(report.slowest[what] ?? 0, performance.now() - before);
    return result;
  };

  // What the app puts off until after the frame: it happens before the next touch.
  const waiting: { work: () => void; isOff: boolean }[] = [];
  const drain = () => {
    for (const job of waiting.splice(0)) if (!job.isOff) job.work();
  };

  const db = createTestDatabase();
  let ids = 0;
  const session = new AuthSession(createFakeStore().store, createFakeGateway().gateway);
  session.start(signedIn(USER));
  const open = (): AccountScope =>
    openAccountScope(USER, {
      session,
      clock: { now: () => new Date(now) },
      ids: { next: () => `00000000-0000-7000-8000-${String((ids += 1)).padStart(12, '0')}` },
      baseUrl: 'https://api.example',
      open: () => ({ db, close: () => undefined, erase: () => undefined }),
      send: () => Promise.reject(new TypeError('offline')),
      notifier: {
        isAllowed: () => Promise.resolve(true),
        ask: () => Promise.resolve(true),
        clear: () => Promise.resolve(),
        ringOnce: () => Promise.resolve(),
        silence: () => Promise.resolve(),
        replace: (triggers) => {
          if (triggers.length > 64) fault('more than 64 notifications', String(triggers.length));
          return Promise.resolve();
        },
      },
      timers: {
        after: (ms, work) => {
          if (ms !== 0) return () => undefined;
          const job = { work, isOff: false };
          waiting.push(job);
          return () => {
            job.isOff = true;
          };
        },
        breathe: () => Promise.resolve(),
      },
      watch: () => () => undefined,
      bundle: () => BUNDLE,
      photos: { files: () => createFakePhotoFiles(), picker: createFakePicker() },
      onCrash: (error) => void fault('onCrash', String(error)),
    });
  let app = open();
  app.start();
  for (let turn = 0; turn < 50 && app.exercises.all().length < 160; turn += 1) await settle();
  if (app.exercises.all().length < 160) fault('the library did not arrive');

  const modules = () =>
    new Modules({ manifests: MANIFESTS, released: RELEASED_STAGES, flags: app.settings });
  modules().applyPreset(
    traits.modules === 'simple' ? 'simple' : traits.modules === 'gym' ? 'gym' : 'all',
  );
  modules().setOn('smartPlan', true);

  // What the person can really lift, kept apart from the app.
  const base = { weak: 0.6, average: 1, strong: 1.7 }[traits.strength];
  const able = new Map<string, number>();
  const oneMax = (exerciseId: string): number => {
    const exercise = app.exercises.find(exerciseId);
    const start =
      able.get(exerciseId) ?? base * (exercise?.isCompound ? 60 : 22) * (0.7 + 0.6 * r.next());
    able.set(exerciseId, start);
    const away = traits.away > 0 && week() > 12 ? 1 - Math.max(0, traits.away - 20) / 400 : 1;
    return start * (1 + traits.gain / 100) ** week() * away;
  };

  // ---- the plan
  const wanted = traits.wanted ? (traits.wanted.split(',') as never[]) : [];
  const limits = traits.limits ? (traits.limits.split(',') as never[]) : [];
  const generated = () => {
    const request = toRequest({
      days: traits.days,
      minutes: traits.minutes,
      goal: traits.goal,
      wanted,
      groups: GEAR[traits.gear],
      limits,
    });
    const plan = generatePlan(
      app.exercises.all().filter(({ isOwn }) => !isOwn),
      request,
    );
    const days = plan.days.map((day) => ({ ...day, name: `${day.kind} ${day.letter}` }));
    if (!app.plan.store.useGenerated('Mój plan', days)) fault('a generated plan was refused');
  };
  const program = () => {
    const list = app.plan.store.programs();
    const chosen = list.length > 0 ? r.pick(list) : null;
    if (!chosen || !app.plan.store.use(chosen)) fault('a ready-made plan was refused');
  };
  const makePlan = () => (traits.plan === 'program' ? program() : generated());
  if (traits.plan !== 'free') makePlan();
  const planText = () => JSON.stringify(app.plan.store.plan()?.days ?? []);
  let expectedPlan = planText();

  // ---- the book of what was really done
  const book: { readonly id: string; readonly sets: Typed[] }[] = [];
  let finished = 0;
  let plateaus = 0;
  let deloads = 0;

  const press = (text: string) => [...text].forEach((key) => app.workout.press(key as Key));
  const text = (kg: number) => String(Math.round(kg * 100) / 100).replace('.', ',');

  /** Types a whole set, whatever kind it is, the way a person would. Null when it was not saved. */
  function typeSet(kg: number, reps: number): Typed[] | null {
    const before = app.workout.view();
    if (!before?.draft) return null;
    const exerciseId = before.exercise.exerciseId as string;
    const typed: Typed[] = [];
    let lastKg: number | null = null;
    for (let step = 0; step < 8; step += 1) {
      const view = app.workout.view();
      if (!view?.draft) return null;
      const [side = 'both', field = 'reps'] = view.draft.active.split('.');
      if (field === 'kg') {
        lastKg = kg;
        press(text(kg));
      } else if (field === 'time') press(String(Math.max(5, Math.min(59, reps + 20))));
      else if (field === 'km') press('1,5');
      else {
        press(String(reps));
        typed.push({ exerciseId, kg: lastKg, reps, side });
      }
      const result = app.workout.primary();
      drain();
      if (result.kind === 'none') return null;
      if (result.kind !== 'moved') return typed;
    }
    fault('a set that cannot be finished', exerciseId);
    return null;
  }

  const stored = (sessionId: string) =>
    app.history.repository
      .exercisesOf(sessionId)
      .flatMap((one) =>
        one.sets
          .filter(({ seconds, reps }) => !(seconds != null && reps === 0))
          .map((set) => [one.exerciseId, set.side, set.grams ?? '-', set.reps].join(' ')),
      )
      .sort();
  const written = (list: readonly Typed[]) =>
    list
      .map(({ exerciseId, side, kg, reps }) =>
        [exerciseId, side, kg === null ? '-' : Math.round(kg * 1000), reps].join(' '),
      )
      .sort();

  async function restart() {
    drain();
    const before = app.workout.view();
    // A killed app says nothing to anybody.
    app = open();
    const after = app.workout.view();
    count('restarts');
    if (before && !after) fault('a running workout was lost after a restart');
    if (before && after) {
      const told = (view: typeof before) =>
        JSON.stringify([
          view.id,
          view.index,
          view.rows.map(({ label, values }) => [label, values]),
          view.draft?.cells,
        ]);
      if (told(before) !== told(after))
        fault(
          'a running workout changed by a restart',
          `${told(before)} -> ${told(after)}`.slice(0, 260),
        );
    }
  }

  async function train(dayId: string | null) {
    const last = app.workouts.finishedSessions();
    const recovery = recoveryOf({
      today: LocalDate.fromInstant(new Date(now)),
      sessions: last,
      chosen: app.settings.get('hints.recovery'),
    });
    const started = timed('start', () =>
      dayId
        ? app.workout.start(dayId)
        : app.workout.startWith(
            'Wolny',
            [r.pick(app.exercises.all()).id, r.pick(app.exercises.all()).id].map(String),
          ),
    );
    if (started !== 'Started')
      return void (dayId && fault('a planned workout did not start', started));
    // A lighter week (docs/09 §6.4): the grid of a day of the plan has half of its sets.
    const isLighter = dayId !== null && app.lighterWeek.isNow();
    if (isLighter) count('workouts in a lighter week');
    const mine: Typed[] = [];
    const sessionId = app.workout.view()?.id ?? '';
    for (let guard = 0; guard < 14; guard += 1) {
      const view = app.workout.view();
      if (!view) break;
      if (view.draft && Object.values(view.draft.cells).some((cell) => cell !== ''))
        fault('a field is not empty at the start of an exercise', view.exercise.name);
      if (recovery && recovery.percent > 0 && view.repeat?.kind === 'last') {
        count('lighter shown');
        const past = app.history.repository.setsOf(view.exercise.exerciseId as string);
        const most = Math.max(0, ...past.map(({ grams }) => grams ?? 0));
        const shown = Object.values(view.repeat.values).map((one) => one?.grams ?? 0);
        if (most > 0 && Math.max(...shown) > most)
          fault('lighter after a break is heavier than ever');
      }
      const max = oneMax(view.exercise.exerciseId as string) * (0.975 + 0.05 * r.next());
      const working = view.rows.filter(({ slot }) => !slot.isWarmup);
      const isFresh = working.every(({ state }) => state !== 'saved');
      const half = Math.max(1, Math.ceil(view.exercise.plannedSets / 2));
      if (isLighter && isFresh && view.exercise.planItemId && working.length !== half)
        fault('a lighter week without half of the sets', `${working.length} of ${half}`);
      // Somebody who said yes to a lighter week does what the grid shows.
      const planned = isLighter ? working.length : view.exercise.plannedSets;
      const [, hi] = view.exercise.reps ?? [8, 12];
      const before = app.history.repository.setsOf(view.exercise.exerciseId as string);
      const lastGrams = before.filter(({ isWarmup }) => !isWarmup).at(-1)?.grams ?? null;
      const goal = app.proposals.goal(view.exercise.exerciseId as string);
      const guess = max / (1 + (hi + 1) / 30);
      const step =
        app.exercises.find(view.exercise.exerciseId as string)?.equipment === 'dumbbell' ? 2 : 2.5;
      let kg =
        (goal ?? lastGrams ?? Math.round((guess * 1000) / (step * 1000)) * step * 1000) / 1000;
      if (kg <= 0) kg = step;
      const lastReps = before.filter(({ grams }) => grams === lastGrams).slice(-planned);
      if (
        !goal &&
        lastGrams &&
        lastReps.length >= planned &&
        lastReps.every(({ reps }) => reps >= hi)
      )
        kg += step;
      if (kg > 990) kg = 990;
      if (traits.habit === 'skips' && r.chance(0.15)) {
        const at = view.index;
        app.workout.skip();
        count('skipped exercises');
        if (app.workout.view()?.index === at) break;
        continue;
      }
      if (traits.habit === 'chaos' && r.chance(0.1)) {
        const other = r.pick(app.exercises.all());
        if (app.workout.swap(other.id)) count('swaps');
        continue;
      }
      if (traits.habit !== 'tidy' && r.chance(0.1)) app.workout.addWarmup();
      const wantedSets = r.chance(0.1) ? planned + 1 : planned;
      for (let set = 0; set < Math.min(10, wantedSets + 1); set += 1) {
        const open_ = app.workout.view();
        if (!open_?.draft) {
          if (set >= wantedSets) break;
          app.workout.addSet();
        }
        const current = app.workout.view();
        if (!current?.draft) break;
        const fatigue = 1 - set * 0.03;
        const reps = Math.max(1, Math.min(99, Math.round(30 * ((max * fatigue) / kg - 1))));
        const usual = Math.max(1, Math.min(reps, hi + 2));
        if (
          current.repeat &&
          r.chance(0.3) &&
          current.draft &&
          !current.exercise.shape?.isUnilateral
        ) {
          app.workout.useRepeat();
          if (traits.habit === 'kills' && r.chance(0.1)) await restart();
          const filled = app.workout.view();
          const values = filled?.repeat?.values;
          const result = app.workout.primary();
          const both = values?.both;
          if (result.kind !== 'none' && result.kind !== 'moved' && both && both.reps > 0)
            mine.push({
              exerciseId: current.exercise.exerciseId as string,
              kg: both.grams === null ? null : both.grams / 1000,
              reps: both.reps,
              side: 'both',
            });
          else if (result.kind === 'none' || result.kind === 'moved') app.workout.clear();
          if (result.kind === 'none') break;
        } else {
          const typed = timed('save', () => typeSet(kg, usual));
          if (!typed) {
            fault(
              'a set could not be typed',
              `${current.exercise.name} ${current.exercise.shape?.kind} kg=${kg} reps=${usual}`,
            );
            break;
          }
          mine.push(...typed);
          count('sets');
        }
        now += 2.5 * MINUTE;
        if (traits.habit === 'kills' && r.chance(0.04)) await restart();
        if (traits.habit === 'chaos' && r.chance(0.05)) {
          const rows = app.workout.view()?.rows.filter(({ state }) => state === 'saved') ?? [];
          const row = rows.at(-1);
          if (row) {
            app.workout.remove(row.slot);
            app.workout.undo();
            count('removed and undone');
          }
        }
        if (set + 1 >= wantedSets && !app.workout.view()?.draft) break;
      }
      const at = app.workout.view()?.index ?? -1;
      if (at !== view.index) continue;
      const next = app.workout.next();
      if (next === null) break;
      app.workout.go(next);
    }
    if (traits.habit === 'chaos' && r.chance(0.05)) {
      // Forgotten: the phone lies in a bag until the next day.
      now += 20 * 60 * MINUTE;
    }
    const result = timed('finish', () => app.workout.finish());
    if (result === 'discarded') {
      if (mine.length > 0) fault('a workout with sets was thrown away');
      return;
    }
    finished += 1;
    count('workouts');
    book.push({ id: sessionId, sets: mine });
    const a = stored(sessionId).join('|');
    const b = written(mine).join('|');
    if (a !== b)
      fault(
        'what was saved is not what was typed',
        `db ${a.slice(0, 150)} :: typed ${b.slice(0, 150)}`,
      );
    if (traits.habit === 'corrects' && r.chance(0.2)) await correct(sessionId);
  }

  async function correct(sessionId: string) {
    if (!app.correction.open(sessionId))
      return void fault('a finished workout cannot be corrected');
    const exercise = app.correction.view()?.exercises.find(({ sets: list }) => list.length > 1);
    const set = exercise?.sets.at(-1);
    if (!exercise || !set) return app.correction.cancel();
    const before = stored(sessionId).length;
    app.correction.removeSet(exercise.key, set.key);
    if (!app.correction.save()) return void fault('a correction was refused');
    count('corrections');
    const entry = book.find(({ id }) => id === sessionId);
    const kept = new Set(stored(sessionId));
    const list = stored(sessionId);
    if (list.length >= before && kept.size > 0 && !set.ids) fault('a correction removed nothing');
    if (entry) {
      // The book follows: whatever is left is the truth from now on.
      entry.sets.splice(
        0,
        entry.sets.length,
        ...list.map((line) => {
          const [exerciseId = '', side = 'both', grams = '-', reps = '0'] = line.split(' ');
          return {
            exerciseId,
            side,
            kg: grams === '-' ? null : Number(grams) / 1000,
            reps: Number(reps),
          };
        }),
      );
    }
  }

  function checkOverview() {
    const today = LocalDate.fromInstant(new Date(now));
    const { days, sessions: past } = app.agenda.get();
    const shift = parseShift(app.settings.get('hints.shift'), today);
    const view = timed('overview', () => overviewOf({ today, days, sessions: past, shift }));
    if (view.doneCount > view.week.length) fault('more done than planned');
    if (view.upcoming.length > 3) fault('too many upcoming');
    if (view.missed) {
      count('missed asked');
      const since = days[0]?.since ?? '';
      const missedOn = today
        .startOfWeek()
        .plusDays(view.missed.weekday - 1)
        .toString();
      if (missedOn <= since)
        fault('asked about a day before the plan', `${missedOn} since ${since}`);
      if (r.chance(0.3)) {
        app.settings.set(
          'hints.shift',
          `${today.startOfWeek().toString()}:${view.missed.weekday}:${view.missed.by}`,
        );
        count('week shifted');
      }
    }
    if (view.today?.isDone) {
      const did = past.some(
        ({ date, planDayId }) => date.equals(today) && planDayId === view.today?.day.id,
      );
      const inWeek = past.some(({ planDayId }) => planDayId === view.today?.day.id);
      if (!did && !inWeek) fault('today is done, though nobody trained');
    }
    return view;
  }

  function answerProposals() {
    const list = timed('proposals', () => app.proposals.open());
    const back = recoveryOf({
      today: LocalDate.fromInstant(new Date(now)),
      sessions: app.workouts.finishedSessions(),
      chosen: app.settings.get('hints.recovery'),
    });
    if (back && app.settings.get('hints.returnAfterBreak') && list.length > 0)
      fault('a proposal while coming back after a break', list.map(({ kind }) => kind).join());
    const keys = list.map(({ key }) => key);
    if (new Set(keys).size !== keys.length) fault('the same proposal twice');
    if (app.lighterWeek.isNow() && list.length > 0)
      fault('a proposal during a lighter week', list.map(({ kind }) => kind).join());
    const byExercise = new Map<string, string[]>();
    for (const one of list)
      if (one.kind !== 'deload')
        byExercise.set(one.exerciseId, [...(byExercise.get(one.exerciseId) ?? []), one.kind]);
    for (const [exerciseId, kinds] of byExercise) {
      if (kinds.includes('progression') && (kinds.includes('plateau') || kinds.includes('swap')))
        fault(
          'contradiction: more weight and a replacement at once',
          app.exercises.find(exerciseId)?.shortName,
        );
    }
    for (const proposal of list) {
      count(`proposal ${proposal.kind}`);
      if (proposal.kind === 'plateau') {
        plateaus += 1;
        if (traits.gain >= 0.25) count('plateau of somebody who makes progress');
        else count('plateau of somebody who stands still');
      }
      if (proposal.kind === 'deload') {
        deloads += 1;
        count(`deload because ${proposal.stalled >= 3 ? 'exercises stand still' : 'reps fall'}`);
        if (traits.gain >= 0.25) count('deload of somebody who makes progress');
        else count('deload of somebody who stands still');
      }
      if (proposal.kind === 'progression') {
        // A proposal is for one place in the plan: compared with what was done there.
        const working = app.history.repository
          .setsOf(proposal.exerciseId)
          .filter(({ isWarmup }) => !isWarmup);
        const last =
          working.filter(({ itemId }) => itemId === proposal.itemId).at(-1) ?? working.at(-1);
        const isDown = proposal.why === 'below';
        count(`proposed weight ${proposal.why ?? 'top'}`);
        if (
          last?.grams != null &&
          (isDown ? proposal.grams >= last.grams : proposal.grams <= last.grams)
        )
          fault('progression the wrong way', `${proposal.why} ${last.grams} -> ${proposal.grams}`);
        if (last?.grams != null && last.grams > 0 && proposal.grams / last.grams > 1.1) {
          count('jump over 10%');
          if (proposal.why !== 'earned') fault('a big step that was not earned', proposal.name);
        }
        const reps = 30 * ((oneMax(proposal.exerciseId) * 1000) / proposal.grams - 1);
        const item = app.plan.store.item(proposal.itemId);
        if (item?.reps && reps < item.reps[0] - 1) count('proposed weight too heavy for the range');
        count('proposed weight');
      }
      const answer =
        traits.answer === 'random'
          ? r.pick(['accept', 'dismiss', 'ignore'] as const)
          : traits.answer;
      const before = planText();
      if (answer === 'ignore') continue;
      if (answer === 'dismiss') {
        if (proposal.kind === 'progression') app.proposals.later(proposal);
        else app.proposals.dismiss(proposal);
        if (planText() !== before) fault('the plan changed although it was declined');
        continue;
      }
      const ok = app.proposals.accept(proposal);
      if (!ok) {
        count('proposal could not be carried out');
        if (planText() !== before) fault('refused, and yet the plan changed');
        continue;
      }
      count('accepted');
      if (proposal.kind === 'deload') {
        const week = app.proposals.lighterWeek();
        const today = LocalDate.fromInstant(new Date(now));
        if (!week || week.first.isoWeekday !== 1 || !today.isBefore(week.first))
          fault('a lighter week that does not begin on the next Monday', week?.first.toString());
        if (app.lighterWeek.isNow()) fault('a lighter week at once, not from Monday');
      }
      if (proposal.kind === 'plateau' || proposal.kind === 'swap') {
        const to = app.exercises.find(proposal.to.id);
        const groups = GEAR[traits.gear].flatMap((group) => EQUIPMENT[group] as readonly string[]);
        if (
          traits.plan !== 'program' &&
          to &&
          to.equipment !== 'bodyweight' &&
          !groups.includes(to.equipment)
        )
          fault(
            'a replacement needs equipment that is not there',
            `${to.shortName} (${to.equipment}), gear ${traits.gear}`,
          );
      }
      if (traits.answer === 'acceptAndUndo') {
        app.proposals.undo(proposal.key);
        if (planText() !== before) fault('undo did not bring the plan back', proposal.kind);
        if (proposal.kind === 'deload' && app.proposals.lighterWeek())
          fault('a lighter week taken back is still there');
        app.proposals.dismiss(proposal);
      }
    }
    expectedPlan = planText();
  }

  for (let day = 0; day < weeks * 7; day += 1) {
    // By the calendar: a day with a change of time is not 24 hours long.
    const date = new Date(2026, 5, 1 + day, traits.hour, 0);
    if (date.getTime() < now) continue;
    now = date.getTime();
    const isAway = traits.away > 0 && day >= 84 && day < 84 + traits.away;
    if (isAway) continue;
    if (planText() !== expectedPlan) fault('the plan changed by itself');
    const view = checkOverview();
    if (traits.plan === 'changes' && day > 0 && day % 35 === 0) {
      if (r.chance(0.5)) program();
      else generated();
      expectedPlan = planText();
      count('plan changed');
      const after = checkOverview();
      if (after.missed) fault('a new plan has a missed day at once');
    }
    if (day % 7 === 3) answerProposals();
    if (traits.modules === 'everything' && day % 2 === 0)
      app.bodyWeight.save(
        LocalDate.fromInstant(new Date(now)).toString(),
        65_000 + Math.round(r.normal() * 500),
      );
    if (!r.chance(traits.adherence)) continue;
    if (traits.plan === 'free') {
      if (day % Math.max(1, Math.round(7 / traits.days)) === 0) await train(null);
    } else if (view.today && !view.today.isDone) await train(view.today.day.id);
  }

  // ---- the whole, at the end
  if (traits.plan !== 'free' && planText() !== expectedPlan) fault('the plan changed by itself');
  const past = app.history.repository.workouts();
  if (past.length !== finished)
    fault('history has another number of workouts', `${past.length} of ${finished}`);
  for (const { id, sets: mine } of book) {
    if (stored(id).join('|') !== written(mine).join('|')) fault('an old workout changed later', id);
  }
  const perExercise = new Map<string, number>();
  for (const { sets: mine } of book)
    for (const { exerciseId, kg, side } of mine)
      if (side === 'both' && kg !== null)
        perExercise.set(
          exerciseId,
          Math.max(perExercise.get(exerciseId) ?? 0, Math.round(kg * 1000)),
        );
  for (const [exerciseId, grams] of perExercise) {
    const raw = app.history.repository
      .setsOf(exerciseId)
      .filter(({ isWarmup, load }) => !isWarmup && !load);
    const most = Math.max(0, ...raw.map(({ grams: one }) => one ?? 0));
    const known = app.history.records.of(exerciseId).heaviest?.grams ?? 0;
    if (known !== most && most > 0 && app.exercises.find(exerciseId)?.setType === 'weight_reps')
      fault('the record is not the heaviest set', `${known} but ${most} (typed ${grams})`);
  }
  const csv = exportCsv(app.history.repository, {
    columns: ['a'],
    sides: { both: '', left: 'L', right: 'P' },
    warmup: 'R',
  });
  const lines = csv.trim().split('\r\n').length - 1;
  const all = past.reduce(
    (sum, { id }) =>
      sum + app.history.repository.exercisesOf(id).reduce((n, one) => n + one.sets.length, 0),
    0,
  );
  if (lines !== all) fault('the export lost sets', `${lines} of ${all}`);
  const running = db.select().from(sessions).where(eq(sessions.status, 'active')).all();
  if (running.length > 0) fault('a workout is still running at the end');
  count('database sets', db.select().from(sets).all().length);
  const firstDay = past.at(-1)?.date;
  if (firstDay && firstDay.daysUntil(START_DAY) > 0) fault('a workout before the beginning');
  count('people');
  if (plateaus > 0) count('people with a plateau flag');
  if (deloads > 0) count('people offered a lighter week');
  if (traits.gain >= 0.25 && deloads > 0) count('people who progress, offered a lighter week');
  if (traits.gain < 0.25 && deloads > 0) count('people who stand still, offered a lighter week');
  if (traits.gain >= 0.25) count('people who progress');
  if (traits.gain >= 0.25 && plateaus > 0) count('people who progress, flagged');
  if (traits.gain < 0.25) count('people who stand still');
  if (traits.gain < 0.25 && plateaus > 0) count('people who stand still, flagged');
  return report;
}

export type { Luck };
