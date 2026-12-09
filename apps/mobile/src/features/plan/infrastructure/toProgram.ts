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

/** English texts are drafts shown only in English; a missing one stays Polish. */
export const toProgram = (id: string, data: Data, language: 'pl' | 'en' = 'pl'): Program => {
  const text = (pl: string, en: string | null | undefined): string =>
    (language === 'en' ? en : null) ?? pl;
  return {
    id,
    version: data.version,
    name: text(data.name_pl, data.name_en),
    subtitle: text(data.subtitle_pl, data.subtitle_en),
    why: text(data.why_pl, data.why_en),
    safety: text(data.safety_pl, data.safety_en),
    level: data.level,
    goal: data.goal,
    daysPerWeek: data.days_per_week,
    weeks: data.length_weeks,
    equipment: data.equipment,
    weekdays: data.suggested_weekdays as IsoWeekday[],
    days: data.days.map((day) => ({
      key: day.key,
      name: text(day.name_pl, day.name_en),
      items: day.items.map(toItem),
    })),
  };
};
