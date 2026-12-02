export type FlagKey =
  | 'training.keepAwake'
  | 'training.warmupSets'
  | 'training.firstSetFromLast'
  | 'training.reserve'
  | 'training.nudge'
  | 'training.liveActivity'
  | 'training.lastResultAtSet'
  | 'hints.returnAfterBreak'
  | 'home.line'
  | 'hints.missedDay'
  | 'hints.exerciseChart'
  | 'summary.repsInfo'
  | 'haptics.setSaved'
  | 'haptics.record'
  | 'haptics.restEnd'
  | 'haptics.workoutEnd'
  | 'motion.recordEffect'
  | 'privacy.crashReports';

/** Where a setting lives; the search leads there. */
export type Section = 'training' | 'summary' | 'motion' | 'account' | 'appearance' | 'modules';

interface Entry {
  readonly section: Section;
  /** Texts are `settings.item.<id>.*`. */
  readonly id: string;
}

export interface FlagEntry extends Entry {
  readonly kind: 'flag';
  readonly key: FlagKey;
}

export interface LinkEntry extends Entry {
  readonly kind: 'link';
}

export type CatalogEntry = FlagEntry | LinkEntry;

const flag = <const Id extends string>(section: Section, id: Id, key: FlagKey) =>
  ({ kind: 'flag', section, id, key }) as const;
const link = <const Id extends string>(section: Section, id: Id) =>
  ({ kind: 'link', section, id }) as const;

/** Everything that can be set and already does something (docs/06 §2). */
export const CATALOG = [
  flag('training', 'keepAwake', 'training.keepAwake'),
  flag('training', 'warmupSets', 'training.warmupSets'),
  flag('training', 'firstSetFromLast', 'training.firstSetFromLast'),
  flag('training', 'reserve', 'training.reserve'),
  flag('training', 'nudge', 'training.nudge'),
  flag('training', 'liveActivity', 'training.liveActivity'),
  flag('training', 'lastResult', 'training.lastResultAtSet'),
  link('training', 'restDefault'),
  flag('training', 'returnAfterBreak', 'hints.returnAfterBreak'),
  flag('training', 'missedDay', 'hints.missedDay'),
  flag('training', 'exerciseChart', 'hints.exerciseChart'),
  flag('training', 'dayLine', 'home.line'),
  flag('summary', 'repsInfo', 'summary.repsInfo'),
  link('summary', 'sections'),
  link('appearance', 'accent'),
  link('appearance', 'mode'),
  link('appearance', 'background'),
  flag('motion', 'setSaved', 'haptics.setSaved'),
  flag('motion', 'record', 'haptics.record'),
  flag('motion', 'restEnd', 'haptics.restEnd'),
  flag('motion', 'workoutEnd', 'haptics.workoutEnd'),
  link('motion', 'animations'),
  flag('motion', 'recordEffect', 'motion.recordEffect'),
  link('account', 'copy'),
  link('account', 'export'),
  flag('account', 'crashReports', 'privacy.crashReports'),
  link('account', 'signOut'),
  link('account', 'remove'),
] as const satisfies readonly CatalogEntry[];
