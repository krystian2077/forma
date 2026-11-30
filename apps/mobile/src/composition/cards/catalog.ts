import { MANIFESTS } from '@/modules/registry';

import type { CardDefinition } from '@/core/presentation/CardDefinition';
import { HISTORY_CARDS } from './historyCards';
import { HOME_CARDS } from './homeCards';
import { PLAN_CARDS } from './planCards';

/** Every card there is: of the core, then of the modules. */
export const CARDS: readonly CardDefinition[] = [
  ...HOME_CARDS,
  ...HISTORY_CARDS,
  ...PLAN_CARDS,
  ...MANIFESTS.flatMap(({ cards }) => cards ?? []),
];
