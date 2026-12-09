/** The shortcuts declared in `app-intents/FormaIntents.swift`; the names must stay the same. */
export type IntentAction =
  | { readonly kind: 'session'; readonly listen: boolean }
  | { readonly kind: 'start'; readonly dayId: string; readonly listen: boolean }
  | { readonly kind: 'home' }
  | { readonly kind: 'supplements' }
  | { readonly kind: 'unknown' };

export interface IntentContext {
  readonly isRunning: boolean;
  /** Null on a free day; `canStart` false once it is done or has no exercises. */
  readonly today: { readonly dayId: string; readonly canStart: boolean } | null;
  readonly isVoiceOn: boolean;
  readonly isSupplementsOn: boolean;
}

function workoutAction(context: IntentContext, listen: boolean): IntentAction {
  if (context.isRunning) return { kind: 'session', listen };
  if (context.today?.canStart) return { kind: 'start', dayId: context.today.dayId, listen };
  // A free or finished day: Trening shows what can be done, one tap away.
  return { kind: 'home' };
}

/** What a shortcut run from Shortcuts, Siri or the Action Button does (docs/09 §8, R-202). */
export function intentAction(name: string, context: IntentContext): IntentAction {
  switch (name) {
    case 'startWorkout':
      return workoutAction(context, false);
    case 'saveSetByVoice':
      return workoutAction(context, context.isVoiceOn);
    case 'openSupplements':
      return context.isSupplementsOn ? { kind: 'supplements' } : { kind: 'home' };
    default:
      return { kind: 'unknown' };
  }
}
