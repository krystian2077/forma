import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { CardDefinition, CardProps, CardSummary } from '@/core/presentation/CardDefinition';
import {
  kilograms,
  maxes,
  useHistory,
  useHistoryTexts,
  useHistoryVersion,
} from '@/features/history';
import { useSetting } from '@/features/settings';
import { CardFace, FittedChart, Symbol } from '@/ui';

const CHART = 48;
const LONGEST = 24;
const NBSP = ' ';

/** Of the exercise done most often. */
function useMax() {
  const { repository } = useHistory();
  const version = useHistoryVersion();
  const [formula] = useSetting('estimatedMax.formula');
  return useMemo(() => {
    const id = version >= 0 ? repository.favoriteExercise() : null;
    const values = id ? maxes(repository.setsOf(id), formula).slice(-LONGEST) : [];
    const last = values.at(-1);
    return id && last !== undefined ? { id, name: repository.nameOf(id), values, last } : null;
  }, [repository, version, formula]);
}

/** Szacowany maks in the history. */
export const maxCard: CardDefinition = {
  type: 'estimatedMax',
  screen: 'history',
  category: 'progress',
  sizes: ['small', 'large'],
  module: 'estimatedMax',
  useSummary(): CardSummary {
    const { t } = useTranslation();
    const max = useMax();
    return {
      hasData: max !== null,
      detail: max ? `${max.name} ${kilograms(max.last)}${NBSP}kg` : t('cards.detail.estimatedMax'),
    };
  },
  Card({ size }: CardProps) {
    const { t } = useTranslation();
    const router = useRouter();
    const { difference } = useHistoryTexts();
    const max = useMax();
    if (!max) return null;
    const { id, name, values, last } = max;
    const value = `${kilograms(last)}${NBSP}kg`;
    const [first = last] = values;
    const change = last === first ? '' : ` · ${difference('weight', last - first)}`;
    return (
      <CardFace
        title={t('cards.name.estimatedMax')}
        value={value}
        detail={`${name}${change}`}
        onPress={() => router.push({ pathname: '/exercise/[id]', params: { id } })}
      >
        {values.length > 1 ? (
          <FittedChart
            values={values}
            height={size === 'large' ? CHART * 2 : CHART}
            accessibilityLabel={`${name}, ${value}`}
          />
        ) : null}
      </CardFace>
    );
  },
  Preview: () => <Symbol name="bolt.fill" size={26} color="accent" />,
};
