import type { Schemas } from '@forma/api';

import type { IsoWeekday } from '@/core/domain/LocalDate';

import type { Program, ProgramItem } from '../domain/program';

type Data = Schemas['ProgramFile'];

const pair = (reps: number[] | null | undefined): readonly [number, number] | null => {
  const [from, to = from] = reps ?? [];
  return from === undefined || to === undefined ? null : [from, to];
};

const toItem = (item: Data['days'][number]['items'][number]): ProgramItem => ({
  exercise: item.exercise,
  sets: item.sets,
  reps: pair(item.reps),
  durationS: item.duration_s ?? null,
  restS: item.rest_s ?? null,
  isUnilateral: item.unilateral ?? null,
});

export const toProgram = (id: string, data: Data): Program => ({
  id,
  version: data.version,
  name: data.name_pl,
  subtitle: data.subtitle_pl,
  why: data.why_pl,
  safety: data.safety_pl,
  level: data.level,
  goal: data.goal,
  daysPerWeek: data.days_per_week,
  weeks: data.length_weeks,
  equipment: data.equipment,
  weekdays: data.suggested_weekdays as IsoWeekday[],
  days: data.days.map(({ key, name_pl: name, items }) => ({ key, name, items: items.map(toItem) })),
});
