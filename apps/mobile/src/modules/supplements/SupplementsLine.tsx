import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { groupsOf, useCabinet } from '@/features/supplements';
import { LineView } from '@/ui';

import type { LineProps } from '../contract/ModuleManifest';

type Part = 'morning' | 'lunch' | 'evening';

/** The part of the day a dose belongs to; before and after a workout are not hours. */
const partOf = (hour: number): Part => (hour < 11 ? 'morning' : hour < 17 ? 'lunch' : 'evening');

/** "Suplementy rano: 1 z 3", while this part of the day lasts and something is left. */
export function SupplementsLine({ fallback, hour }: LineProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const part = partOf(hour);
  const { supplements, day } = useCabinet();
  const items = groupsOf(supplements, day).find(({ when }) => when === part)?.items ?? [];
  const taken = items.filter(({ at }) => at !== null).length;
  if (items.length === 0 || taken === items.length) return fallback;
  return (
    <LineView
      text={t(`line.supplements.${part}`, { taken, all: items.length })}
      symbol="pills.fill"
      action={{ label: t('line.open'), onPress: () => router.navigate('/supplements') }}
      onWhy={() => router.push({ pathname: '/workout/line', params: { kind: 'supplements' } })}
    />
  );
}
