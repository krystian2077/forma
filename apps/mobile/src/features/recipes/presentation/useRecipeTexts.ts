import { useTranslation } from 'react-i18next';

import { formatNumber } from '@/platform/format/format';
import { pluralForm } from '@/platform/format/plural';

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
      const { unit } = ingredient;
      return qty === 0 ? '' : `${formatNumber(qty / THOUSAND)}${unit ? `${NBSP}${unit}` : ''}`;
    },
    count: (count: number) => t(`recipes.count.${pluralForm(count, i18n.language)}`, { count }),
  };
}
