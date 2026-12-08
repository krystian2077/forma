import type { ComponentType, ReactNode } from 'react';

import type { CardDefinition } from '@/core/presentation/CardDefinition';
import type { ModuleId } from '@/core/domain/ModuleId';

/** The places of the core a module may add something to (docs/17 §2.4). */
export type SlotName =
  | 'workout.belowHeader'
  | 'workout.keypadShortcut'
  | 'workout.overlay'
  | 'summary.records'
  | 'summary.badges'
  | 'summary.end'
  | 'details.end'
  | 'plan.end'
  | 'settings.moduleScreens'
  | 'tabbar.tabs';

export type Preset = 'simple' | 'gym' | 'all';
export type Stage = 'mvp' | 'stage2' | 'stage3';
export type Permission = 'health' | 'notifications' | 'microphone' | 'speech' | 'camera' | 'photos';

/** A module's own line of the day: what it has to say, or else what comes after it. */
export interface LineProps {
  readonly fallback: ReactNode;
  /** The day and the hour the core read, so that all lines agree. */
  readonly today: string;
  readonly hour: number;
}

export interface ModuleLine {
  /** Lower comes first (docs/22 §5: supplements 4, records 5). */
  readonly order: number;
  readonly Line: ComponentType<LineProps>;
}

/** Texts live in i18n under `modules.<id>`. */
export interface ModuleManifest {
  readonly id: ModuleId;
  /** An SF Symbol. */
  readonly icon: string;
  readonly section: 'during' | 'progress' | 'body' | 'sharing';
  readonly isOnByDefault: boolean;
  readonly presets: readonly Preset[];
  readonly stage: Stage;
  readonly requires?: readonly ModuleId[];
  readonly permissions?: readonly Permission[];
  /** Cards this module adds to the screens that are put together by the person. */
  readonly cards?: readonly CardDefinition[];
  readonly slots?: Readonly<Partial<Record<SlotName, ComponentType>>>;
  readonly line?: ModuleLine;
}
