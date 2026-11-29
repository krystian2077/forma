import type { ModuleManifest, Stage } from './contract/ModuleManifest';
import { balance } from './balance/manifest';
import { body } from './body/manifest';
import { estimatedMax } from './estimatedMax/manifest';
import { healthWeight } from './healthWeight/manifest';
import { machineSetting } from './machineSetting/manifest';
import { monthSummary } from './monthSummary/manifest';
import { planSharing } from './planSharing/manifest';
import { plates } from './plates/manifest';
import { quickRepeat } from './quickRepeat/manifest';
import { recipes } from './recipes/manifest';
import { records } from './records/manifest';
import { restTimer } from './restTimer/manifest';
import { smartPlan } from './smartPlan/manifest';
import { supersets } from './supersets/manifest';
import { supplements } from './supplements/manifest';
import { voice } from './voice/manifest';
import { watch } from './watch/manifest';
import { watchSolo } from './watchSolo/manifest';
import { workoutNote } from './workoutNote/manifest';

/** A new module is a new folder and one line here. */
export const MANIFESTS: readonly ModuleManifest[] = [
  quickRepeat,
  machineSetting,
  restTimer,
  supersets,
  plates,
  voice,
  records,
  estimatedMax,
  balance,
  smartPlan,
  workoutNote,
  monthSummary,
  supplements,
  body,
  healthWeight,
  watch,
  watchSolo,
  recipes,
  planSharing,
];

/** Later stages stay invisible until they are finished: there is no "coming soon". */
export const RELEASED_STAGES: readonly Stage[] = ['mvp'];
