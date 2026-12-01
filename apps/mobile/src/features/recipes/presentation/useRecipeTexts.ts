import { useTranslation } from 'react-i18next';

import { formatNumber } from '@/platform/format/format';
import { pluralForm } from '@/platform/format/plural';

import { fractionText, unitFor } from '../domain/measure';
import { scaled, THOUSAND, type Ingredient, type Recipe } from '../domain/recipe';

const NBSP = '\u00a0';

export function useRecipeTexts() {
  const { t, i18n } = useTranslation();
  return {
    about: ({ category, minutes }: Recipe) =>
      [
        t(`recipes.category.${category}`),
        minutes > 0 ? t('recipes.minutes', { count: minutes }) : '',
      ]
        .filter(Boolean)
        .join(' · '),
    quantity(ingredient: Ingredient, from: number, to: number): string {
      const qty = scaled(ingredient, from, to);
      if (qty === 0) return '';
      const unit = unitFor(ingredient.unit, qty);
      const number = fractionText(qty) ?? formatNumber(qty / THOUSAND);
      return unit ? `${number}${NBSP}${unit}` : number;
    },
    count: (count: number) => t(`recipes.count.${pluralForm(count, i18n.language)}`, { count }),
  };
}
