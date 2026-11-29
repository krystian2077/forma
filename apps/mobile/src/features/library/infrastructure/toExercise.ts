import type { Schemas } from '@forma/api';

import { createId } from '@/core/domain/Id';

import type { Exercise } from '../domain/Exercise';

export type ExerciseData = Schemas['ExerciseFile'];

export const toExercise = (id: string, data: ExerciseData): Exercise => ({
  id: createId(id),
  key: data.base_key,
  namePl: data.name_pl,
  shortName: data.short_pl ?? data.name_pl,
  nameEn: data.name_en,
  aliases: data.aliases ?? [],
  equipment: data.equipment,
  equipmentDetail: data.equipment_detail_pl ?? null,
  primaryMuscles: data.primary_muscles,
  secondaryMuscles: data.secondary_muscles ?? [],
  setType: data.default_set_type,
  isUnilateral: data.unilateral,
  popularity: data.popularity ?? 0,
  technique: data.technique_pl,
  substitutes: data.substitutes ?? [],
});
