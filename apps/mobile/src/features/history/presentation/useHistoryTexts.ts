import { useTranslation } from 'react-i18next';

import { formatNumber } from '@/platform/format/format';
import { pluralForm } from '@/platform/format/plural';

import type { EarnedBadge } from '../application/ports';
import type { Measure } from '../domain/calendar';
import type { Comparison } from '../domain/comparison';
import type { RecordEvent } from '../domain/records';

const NBSP = ' ';
const GRAMS = 1000;

export const kilograms = (grams: number): string => formatNumber(grams / GRAMS);

/** Volume is a large number: whole kilograms say enough. */
export const volumeText = (grams: number): string =>
  formatNumber(grams / GRAMS, { maxDecimals: 0 });

const signed = (value: number): string => `${value > 0 ? '+' : ''}${formatNumber(value)}`;

/** Texts about the past that depend on numbers. */
export function useHistoryTexts() {
  const { t, i18n } = useTranslation();
  const form = (count: number) => pluralForm(count, i18n.language);
  const reps = t('workout.grid.reps');
  return {
    sets: (count: number) => t(`workout.sets.${form(count)}`, { count }),
    newRecords: (count: number) => t(`summary.newRecords.${form(count)}`, { count }),
    strongest: (name: string, count: number) =>
      t(`summary.strongest.${form(count)}`, { name, count }),
    comparison: (comparison: Comparison): string => {
      if (comparison.kind === 'same') return t('summary.same');
      const { kind, difference } = comparison;
      if (kind === 'weight') return `${signed(difference / GRAMS)}${NBSP}kg`;
      const text = `${signed(difference)}${NBSP}${reps}`;
      return kind === 'total' ? t('summary.inTotal', { text }) : text;
    },
    difference: (measure: Measure, value: number): string =>
      measure === 'weight' ? `${signed(value / GRAMS)}${NBSP}kg` : `${signed(value)}${NBSP}${reps}`,
    record: ({ kind, grams, reps: count }: RecordEvent): string => {
      if (kind === 'weight') return `${kilograms(grams)}${NBSP}kg`;
      const text = `${count}${NBSP}${reps}`;
      return grams === 0 ? text : `${text}${NBSP}×${NBSP}${kilograms(grams)}${NBSP}kg`;
    },
    badge: ({ kind }: Pick<EarnedBadge, 'kind'>) => t(`badges.${kind}`),
    /** What is written on the badge itself. */
    badgeMark: ({ kind, level }: Pick<EarnedBadge, 'kind' | 'level'>) =>
      t(`badges.mark.${kind}`, { level }),
  };
}
