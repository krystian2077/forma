import { useTranslation } from 'react-i18next';

import type { IsoWeekday } from '@/core/domain/LocalDate';
import { pluralForm } from '@/platform/format/plural';

import { UNKNOWN_EXERCISE } from '../domain/overview';
import { textsOf, type SetValues } from '../domain/setDraft';

const FIRST_CHIPS = 2;
const NBSP = ' ';

/** "45 × 12", or "20 × 10 / 17,5 × 9" for two sides. */
export function valuesText(values: SetValues): string {
  return Object.values(textsOf(values))
    .map((side) => [side?.kg, side?.reps].filter(Boolean).join(`${NBSP}×${NBSP}`))
    .join(' / ');
}

/** A plan may arrive before the library that names its exercises. */
const known = (names: readonly string[]) => names.filter((name) => name !== UNKNOWN_EXERCISE);

const moreText = (names: readonly string[], shown: readonly string[]): string => {
  const rest = names.length - shown.length;
  return shown.length > 0 && rest > 0 ? `+${rest}` : '';
};

/** Texts of a workout that depend on numbers. */
export function useWorkoutTexts() {
  const { t, i18n } = useTranslation();
  const form = (count: number) => pluralForm(count, i18n.language);
  const exercises = (count: number) => t(`workout.exercises.${form(count)}`, { count });
  const sets = (count: number) => t(`workout.sets.${form(count)}`, { count });
  const ago = (days: number) => {
    if (days === 0) return t('workout.today');
    return days === 1 ? t('workout.yesterday') : t('workout.daysAgo', { count: days });
  };
  return {
    size: (exerciseCount: number, setCount: number) =>
      `${exercises(exerciseCount)} · ${sets(setCount)}`,
    ago,
    weekdayShort: (weekday: IsoWeekday) => t(`weekday.short.${weekday}`),
    weekdayLong: (weekday: IsoWeekday) => t(`weekday.long.${weekday}`),
    /** "RDL, leg press, leg extension" and "+2", apart: only the names may be cut. */
    list: (names: readonly string[], shown: number) => {
      const first = known(names).slice(0, shown);
      return { names: first.join(', '), more: moreText(names, first) };
    },
    chips: (names: readonly string[]) => {
      const first = known(names).slice(0, FIRST_CHIPS);
      return [...first, moreText(names, first)].filter(Boolean);
    },
  };
}
