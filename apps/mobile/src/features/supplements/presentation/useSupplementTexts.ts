import { useTranslation } from 'react-i18next';

import { formatNumber } from '@/platform/format/format';
import { pluralForm } from '@/platform/format/plural';

import type { Supplement, Unit } from '../domain/supplement';

const THOUSAND = 1000;
const NBSP = '\u00a0';

export function useSupplementTexts() {
  const { t, i18n } = useTranslation();
  const form = (count: number) => pluralForm(count, i18n.language);
  const unitText = (unit: Unit) => t(`supplements.unit.${unit}`);
  return {
    unitText,
    dose: ({ dose, unit }: Pick<Supplement, 'dose' | 'unit'>) =>
      `${formatNumber(dose / THOUSAND)}${NBSP}${unitText(unit)}`,
    inARow: (count: number) => t(`supplements.inARow.${form(count)}`, { count }),
    servings: (count: number) => t(`supplements.servings.${form(count)}`, { count }),
  };
}
