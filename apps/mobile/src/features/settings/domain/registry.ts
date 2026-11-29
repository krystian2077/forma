type Guard<Value> = (value: unknown) => value is Value;

interface Setting<Value> {
  readonly default: Value;
  /** Values come from the server and from older versions, so every one is checked. */
  readonly accepts: Guard<Value>;
}

const flag = (value: boolean): Setting<boolean> => ({
  default: value,
  accepts: (candidate): candidate is boolean => typeof candidate === 'boolean',
});

const choice = <const Options extends readonly string[]>(
  options: Options,
  value: Options[number],
): Setting<Options[number]> => ({
  default: value,
  accepts: (candidate): candidate is Options[number] =>
    options.some((option) => option === candidate),
});

const seconds = (value: number, max: number): Setting<number> => ({
  default: value,
  accepts: (candidate): candidate is number =>
    typeof candidate === 'number' &&
    Number.isInteger(candidate) &&
    candidate >= 0 &&
    candidate <= max,
});

const LONGEST_REST_S = 3600;
const ACCENTS = ['blue', 'pink', 'purple', 'indigo', 'mint', 'green', 'orange', 'red'] as const;
const SET_TYPES = ['auto', 'weight_reps', 'reps_only', 'bodyweight', 'time', 'cardio'] as const;

/** Every setting of docs/06 §2. Units and language belong to the profile. */
export const SETTINGS = {
  'training.startView': choice(['today', 'choice'], 'today'),
  'training.keepAwake': flag(true),
  'training.warmupSets': flag(true),
  'training.firstSetFromLast': flag(true),
  'training.restDefault': seconds(360, LONGEST_REST_S),
  'training.lastResultAtSet': flag(false),
  'training.newExerciseType': choice(SET_TYPES, 'auto'),
  'hints.returnAfterBreak': flag(true),
  'hints.missedDay': flag(true),
  'hints.exerciseChart': flag(true),
  'summary.repsInfo': flag(true),
  'appearance.accent': choice(ACCENTS, 'blue'),
  'appearance.mode': choice(['dark', 'light', 'system'], 'dark'),
  'appearance.background': choice(['black', 'graphite'], 'black'),
  'appearance.iconFollowsAccent': flag(true),
  'haptics.setSaved': flag(true),
  'haptics.record': flag(true),
  'haptics.restEnd': flag(true),
  'haptics.workoutEnd': flag(false),
  'motion.animations': choice(['full', 'calm', 'none'], 'full'),
  'motion.recordEffect': flag(true),
  'sounds.enabled': flag(false),
  'privacy.crashReports': flag(true),
} as const;

export type SettingKey = keyof typeof SETTINGS;
export type SettingValue<Key extends SettingKey> = (typeof SETTINGS)[Key]['default'];

/** A value this version does not understand counts as not set; it stays stored untouched. */
export function valueOf<Key extends SettingKey>(key: Key, stored: unknown): SettingValue<Key> {
  const setting: Setting<SettingValue<Key>> = SETTINGS[key] as unknown as Setting<
    SettingValue<Key>
  >;
  return setting.accepts(stored) ? stored : setting.default;
}
