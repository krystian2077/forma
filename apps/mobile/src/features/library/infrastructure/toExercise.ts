import type { Schemas } from '@forma/api';

import { createId } from '@/core/domain/Id';
import type { exercises } from '@/platform/db/schema/account';

import type { Exercise } from '../domain/Exercise';

export type ExerciseData = Schemas['ExerciseFile'];

type OwnRow = typeof exercises.$inferSelect;

/** Own exercises come first among equals: whoever made one, looks for it. */
const OWN_POPULARITY = 100;

export const toOwnExercise = (row: OwnRow): Exercise => ({
  id: createId(row.id),
  key: row.id,
  namePl: row.name,
  name: row.name,
  shortName: row.name,
  nameEn: row.name,
  aliases: [],
  equipment: row.equipment,
  equipmentDetail: null,
  primaryMuscles: row.primary_muscles,
  secondaryMuscles: row.secondary_muscles,
  setType: row.default_set_type,
  isUnilateral: row.unilateral,
  isCompound: false,
  level: 'beginner',
  popularity: OWN_POPULARITY,
  technique: { start: '', steps: [], mistakes: [] },
  substitutes: [],
  isOwn: true,
});

/** English texts are drafts (`reviewed_by: null`) shown only in English; missing ones stay Polish. */
const texts = (data: ExerciseData, language: 'pl' | 'en') =>
  language === 'en'
    ? {
        name: data.name_en,
        shortName: data.name_en,
        technique: data.technique_en ?? data.technique_pl,
      }
    : {
        name: data.name_pl,
        shortName: data.short_pl ?? data.name_pl,
        technique: data.technique_pl,
      };

export const toExercise = (
  id: string,
  data: ExerciseData,
  language: 'pl' | 'en' = 'pl',
): Exercise => ({
  id: createId(id),
  key: data.base_key,
  namePl: data.name_pl,
  ...texts(data, language),
  nameEn: data.name_en,
  aliases: data.aliases ?? [],
  equipment: data.equipment,
  equipmentDetail: data.equipment_detail_pl ?? null,
  primaryMuscles: data.primary_muscles,
  secondaryMuscles: data.secondary_muscles ?? [],
  setType: data.default_set_type,
  isUnilateral: data.unilateral,
  isCompound: data.mechanic === 'compound',
  level: data.level,
  popularity: data.popularity ?? 0,
  substitutes: data.substitutes ?? [],
  isOwn: false,
});
