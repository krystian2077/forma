import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import { useWorkout, valuesText, type QuickRepeat } from '@/features/workout';
import { formatNumber } from '@/platform/format/format';

import { fitSet, type Fitted, type SetNeeds } from '../domain/fitSet';
import type { VoiceState } from '../application/VoiceEntry';
import { needsOf, sideLeft } from './voiceSet';

const WARM_UP_LABEL = 'R';
const GRAMS_PER_KG = 1000;

/** What the panel shows and offers once a sentence was heard, or could not be. */
export type Outcome =
  | { readonly kind: 'listening'; readonly text: string }
  | {
      readonly kind: 'set';
      readonly text: string;
      /** "Rozgrzewka · Lewa": what kind of set, above the values. */
      readonly mark: string;
      readonly chips: readonly string[];
      readonly save: string;
      readonly fitted: Extract<Fitted, { kind: 'ready' }>;
      readonly side: 'left' | 'right' | null;
      readonly isWarmup: boolean;
    }
  | {
      readonly kind: 'repeat';
      readonly text: string;
      readonly chips: readonly string[];
      readonly save: string;
    }
  | { readonly kind: 'skip'; readonly text: string; readonly question: string }
  | {
      readonly kind: 'retry';
      readonly text: string;
      readonly note: string;
      readonly chips: readonly string[];
    }
  | { readonly kind: 'denied'; readonly note: string };

function useActiveLabel(): string {
  return useWorkout(
    (view) =>
      view?.rows.find(({ state }) => state === 'active' || state === 'editing')?.label ?? '',
  );
}

type Translate = TFunction;

function chipsOf(t: Translate, grams: number | null, reps: number | null): string[] {
  const chips: string[] = [];
  if (grams !== null) {
    const value = formatNumber(grams / GRAMS_PER_KG, { maxDecimals: 2 });
    chips.push(t('voice.kg', { value }));
  }
  if (reps !== null) chips.push(t('voice.reps', { count: reps }));
  return chips;
}

const PROBLEMS = {
  'no-speech': 'voice.noSpeech',
  denied: 'voice.denied',
  unavailable: 'voice.unavailable',
  interrupted: 'voice.interrupted',
  failed: 'voice.failed',
} as const;

interface Context {
  readonly t: Translate;
  readonly label: string;
  readonly needs: SetNeeds | null;
  readonly repeat: QuickRepeat | null;
  readonly name: string;
  readonly sideLeft: 'left' | 'right' | 'both' | null;
}

type HeardState = Extract<VoiceState, { kind: 'heard' }>;

function saveLabel({ t, label }: Context, isWarmup: boolean): string {
  return isWarmup || label === WARM_UP_LABEL
    ? t('voice.saveWarmup')
    : t('voice.save', { number: label });
}

function readyOutcome(
  context: Context,
  { text, heard }: HeardState,
  fitted: Extract<Fitted, { kind: 'ready' }>,
): Outcome {
  const { t } = context;
  const isWarmup = heard.kind === 'set' && heard.isWarmup;
  const side = heard.kind === 'set' ? heard.side : null;
  const marks: string[] = [];
  if (isWarmup) marks.push(t('voice.warmup'));
  if (side) marks.push(side === 'left' ? t('voice.left') : t('voice.right'));
  const chips = chipsOf(t, fitted.grams, fitted.reps);
  // One side of two: it is typed in, the other side is still to come.
  const isPart = side !== null && context.sideLeft !== null && context.sideLeft !== side;
  const save = isPart ? t('voice.fillSide') : saveLabel(context, isWarmup);
  return { kind: 'set', text, mark: marks.join(' · '), chips, save, fitted, side, isWarmup };
}

function retry(text: string, note: string, chips: readonly string[] = []): Outcome {
  return { kind: 'retry', text, note, chips };
}

function repeatOutcome(context: Context, text: string, repeat: QuickRepeat | null): Outcome {
  if (!repeat) return retry(text, context.t('voice.noRepeat'));
  const chips = [valuesText(repeat.values)];
  return { kind: 'repeat', text, chips, save: saveLabel(context, false) };
}

/** A weight said for an exercise without one is not dropped silently. */
const isWeightless = (needs: SetNeeds | null, heard: HeardState['heard']): boolean =>
  needs?.kg === false && heard.kind === 'set' && heard.grams !== null;

function heardOutcome(context: Context, state: HeardState): Outcome {
  const { t, needs, repeat, name } = context;
  const { text, heard } = state;
  const fitted: Fitted = needs ? fitSet(heard, needs) : { kind: 'unclear' };
  switch (fitted.kind) {
    case 'ready':
      return readyOutcome(context, state, fitted);
    case 'repeat':
      return repeatOutcome(context, text, repeat);
    case 'skip':
      return { kind: 'skip', text, question: t('voice.skip', { name }) };
    case 'missing': {
      const note = fitted.field === 'kg' ? t('voice.missingKg') : t('voice.missingReps');
      return retry(text, note, chipsOf(t, fitted.grams, fitted.reps));
    }
    case 'unclear':
      return retry(text, isWeightless(needs, heard) ? t('voice.noWeight') : t('voice.unclear'));
  }
}

/** A word, not an object: the store hands the same value until the set changes. */
function useNeeds(): SetNeeds | null {
  const takes = useWorkout((view) => {
    const found = needsOf(view?.draft ?? null);
    return found ? (found.kg ? 'weight' : 'reps') : 'nothing';
  });
  return takes === 'nothing' ? null : { kg: takes === 'weight', reps: true };
}

/** The words of the panel, from what was heard and from the set being typed. */
export function useOutcome(state: Exclude<VoiceState, { kind: 'closed' }>): Outcome {
  const { t } = useTranslation();
  const context: Context = {
    t,
    label: useActiveLabel(),
    needs: useNeeds(),
    repeat: useWorkout((view) => view?.repeat ?? null),
    name: useWorkout((view) => view?.exercise.name ?? ''),
    sideLeft: useWorkout((view) => sideLeft(view?.draft ?? null)),
  };
  if (state.kind === 'listening') return { kind: 'listening', text: state.text };
  if (state.kind === 'heard') return heardOutcome(context, state);
  const note = t(PROBLEMS[state.problem]);
  return state.problem === 'denied' ? { kind: 'denied', note } : retry('', note);
}
