import { useTranslation } from 'react-i18next';

import type { IsoWeekday } from '@/core/domain/LocalDate';
import { formatRange } from '@/platform/format/format';
import { pluralForm } from '@/platform/format/plural';

import type { PlanExercise } from '../application/ports';
import type { PlanItem } from '../domain/planDay';
import type { Level } from '../domain/program';
import { weekdayRanges } from '../domain/weekdays';

const NBSP = '\u00a0';
const MINUTE = 60;

export function usePlanTexts() {
  const { t, i18n } = useTranslation();
  const form = (count: number) => pluralForm(count, i18n.language);
  const short = (weekday: IsoWeekday) => t(`weekday.short.${weekday}`).toLowerCase();

  const duration = (seconds: number): string => {
    const minutes = Math.floor(seconds / MINUTE);
    const rest = seconds % MINUTE;
    const parts = [
      ...(minutes > 0 ? [t('plan.minutes', { count: minutes })] : []),
      ...(rest > 0 || minutes === 0 ? [t('plan.seconds', { count: rest })] : []),
    ];
    return parts.join(' ');
  };

  /** "3 × 8–12", "3 × 30 s" */
  const amount = ({ sets, reps, durationS }: Pick<PlanItem, 'sets' | 'reps' | 'durationS'>) => {
    const each = reps ? formatRange(...reps) : durationS ? duration(durationS) : '';
    return each
      ? `${sets}${NBSP}×${NBSP}${each}`
      : t(`workout.sets.${form(sets)}`, { count: sets });
  };

  return {
    days: (count: number) => t(`plan.days.${form(count)}`, { count }),
    weeks: (count: number) => t(`plan.weeks.${form(count)}`, { count }),
    plans: (count: number) => t(`plan.plans.${form(count)}`, { count }),
    sets: (count: number) => t(`workout.sets.${form(count)}`, { count }),
    exercises: (count: number) => t(`workout.exercises.${form(count)}`, { count }),
    level: (level: Level) => t(`plan.level.${level}`),
    minutes: (count: number) => t('plan.about', { count }),
    /** "pn–pt", "pn, śr, pt" */
    weekdays: (weekdays: readonly IsoWeekday[]) =>
      weekdayRanges(weekdays)
        .map(([first, last]) => (first === last ? short(first) : `${short(first)}–${short(last)}`))
        .join(', '),
    weekdayShort: (weekday: IsoWeekday) => t(`weekday.short.${weekday}`),
    weekdayLong: (weekday: IsoWeekday) => t(`weekday.long.${weekday}`),
    duration,
    amount,
    /** "Wyciąg górny · 3 × 8–12 · 6 min" */
    item: (item: PlanItem, exercise: PlanExercise | null, equipment: string) => {
      const isUnilateral = item.isUnilateral ?? exercise?.isUnilateral ?? false;
      const parts = [
        equipment.charAt(0).toUpperCase() + equipment.slice(1),
        amount(item),
        isUnilateral ? t('plan.oneSide') : '',
        item.restS === null ? '' : duration(item.restS),
      ];
      return parts.filter(Boolean).join(' · ');
    },
  };
}
