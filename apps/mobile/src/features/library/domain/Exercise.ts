import type { Id } from '@/core/domain/Id';
import type { Muscle } from '@/core/domain/Muscle';

export interface Technique {
  readonly start: string;
  readonly steps: readonly string[];
  readonly mistakes: readonly string[];
}

export interface Exercise {
  readonly id: Id<'Exercise'>;
  readonly key: string;
  /** Searched, sorted and shared by; the name shown is `name`. */
  readonly namePl: string;
  /** In the language of the app. */
  readonly name: string;
  /** For headings and chips, in the language of the app. */
  readonly shortName: string;
  readonly nameEn: string;
  readonly aliases: readonly string[];
  readonly equipment: string;
  readonly equipmentDetail: string | null;
  readonly primaryMuscles: readonly Muscle[];
  readonly secondaryMuscles: readonly Muscle[];
  readonly setType: 'weight_reps' | 'reps_only' | 'bodyweight' | 'time' | 'cardio';
  readonly isUnilateral: boolean;
  readonly isCompound: boolean;
  readonly level: 'beginner' | 'intermediate' | 'advanced';
  /** From 0 to 100; decides between equally good matches. */
  readonly popularity: number;
  readonly technique: Technique;
  readonly substitutes: readonly string[];
  /** Made by the person; the library of the app has no technique for it. */
  readonly isOwn: boolean;
}
