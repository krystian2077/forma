import type { ComponentType } from 'react';

import type { ModuleId } from '../domain/ModuleId';

/** Their names are in i18n. */
export const CARD_TYPES = [
  'weekGoal',
  'thisWeek',
  'plan',
  'weight',
  'lastWorkout',
  'ready',
  'lastRecord',
  'pinned',
  'volume',
  'regularity',
  'recentRecords',
  'bodyWeight',
  'nextWorkout',
  'planBalance',
  'muscleMap',
  'weekTime',
  'balance',
  'estimatedMax',
  'notes',
  'month',
  'proposals',
  'supplements',
  'planProgress',
] as const;

export type CardType = (typeof CARD_TYPES)[number];

export interface CardProps {
  readonly size: 'small' | 'large';
  readonly config: Readonly<Record<string, unknown>>;
}

export interface CardSummary {
  /** A card without data does not stand on the screen, only in its edit mode. */
  readonly hasData: boolean;
  /** One line under the name of the card. */
  readonly detail: string;
  /** Why this card, for a person who uses the app like this one. */
  readonly recommended?: string | null;
  /** Why the card cannot be put on the screen now (D-11); null or missing when it can. */
  readonly unavailable?: string | null;
}

/**
 * One of the cards a person may put on a screen (docs/06 §4). Its name is in i18n, under
 * `cards.name.<type>`. Modules bring theirs in the manifest.
 */
export interface CardDefinition {
  readonly type: CardType;
  readonly screen: 'home' | 'history' | 'plan';
  readonly category: 'progress' | 'body' | 'plan';
  /** The first one is the size it is added with. */
  readonly sizes: readonly [CardProps['size'], ...CardProps['size'][]];
  /** Adding the card turns the module on. */
  readonly module?: ModuleId;
  /** Where the content of the card is chosen. */
  readonly settings?: '/cards/pinned';
  readonly useSummary: () => CardSummary;
  readonly Card: ComponentType<CardProps>;
  /** A picture of the card for the gallery. */
  readonly Preview: ComponentType;
}
