import { useTranslation } from 'react-i18next';

import { useAccountScope } from '@/composition/AccountScopeContext';
import type { IsoWeekday } from '@/core/domain/LocalDate';
import type { Exercise } from '@/features/library';
import { usePlanStore, type PlanDay } from '@/features/plan';
import { formatNumber } from '@/platform/format/format';

import { OWN, type Recognized, type RecognizedDay } from '../application/pasted';

type Item = PlanDay['items'][number];
type Line = Recognized<Exercise>;

const GRAMS = 1000;

/** The numbers that were written, wherever they make sense for this kind of exercise. */
function withNumbers(item: Item, { line: { amount, grams } }: Line): Item {
  const isTimed = item.reps === null;
  const note = grams === null ? null : `${formatNumber(grams / GRAMS)} kg`;
  if (!amount) return { ...item, note };
  const { sets, reps, durationS } = amount;
  return isTimed
    ? { ...item, sets, durationS: durationS ?? item.durationS, note }
    : { ...item, sets, reps: reps ?? item.reps, note };
}

/** Exercises that the library does not know are made under the name that was written. */
export function useKeepPasted() {
  const { t } = useTranslation();
  const store = usePlanStore();
  const { scope } = useAccountScope();
  const makeOwn = (name: string): string =>
    scope?.ownExercises.add({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      equipment: 'other',
      main: [],
      helping: [],
      isUnilateral: false,
      setType: 'weight_reps',
    }) ?? '';

  return (days: readonly RecognizedDay<Exercise>[]) => {
    const made = new Map<string, string>();
    const idOf = ({ chosen, line }: Line): string => {
      if (chosen !== OWN) return chosen;
      const key = line.name.toLowerCase();
      const id = made.get(key) ?? makeOwn(line.name);
      made.set(key, id);
      return id;
    };
    store.addDays(
      days.map(({ name, weekdays, lines }) => ({
        name: name || t('paste.noName'),
        weekdays: weekdays as IsoWeekday[],
        items: lines.flatMap((line) => {
          const item = store.newItem(idOf(line));
          return item ? [withNumbers(item, line)] : [];
        }),
      })),
    );
  };
}
