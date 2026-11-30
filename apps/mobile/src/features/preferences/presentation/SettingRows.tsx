import { useTranslation } from 'react-i18next';
import { useSetting } from '@/features/settings';

import { IconSquare, ListRow, Stepper, Toggle, type SymbolName } from '@/ui';

import type { FlagKey } from '../domain/catalog';

/** The switches that stand on a screen of their own, with a line of explanation. */
type FlagId =
  | 'keepAwake'
  | 'warmupSets'
  | 'firstSetFromLast'
  | 'returnAfterBreak'
  | 'missedDay'
  | 'exerciseChart'
  | 'setSaved'
  | 'record'
  | 'restEnd'
  | 'workoutEnd'
  | 'recordEffect'
  | 'crashReports';

interface FlagRowProps {
  readonly id: FlagId;
  readonly settingKey: FlagKey;
  readonly symbol?: SymbolName;
  readonly color?: string | null;
}

/** A switch that works at once, wherever it is shown. */
export function FlagRow({ id, settingKey, symbol, color }: FlagRowProps) {
  const { t } = useTranslation();
  const [isOn, setOn] = useSetting(settingKey);
  const title = t(`settings.item.${id}.title`);
  return (
    <ListRow
      title={title}
      subtitle={t(`settings.hint.${id}`)}
      {...(symbol ? { icon: <IconSquare symbol={symbol} color={color} /> } : {})}
      control={<Toggle accessibilityLabel={title} isOn={isOn} onChange={setOn} />}
    />
  );
}

const REST_STEP_S = 30;
const LONGEST_REST_S = 900;

export const minutesText = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Used where the plan gives an exercise no rest of its own. */
export function RestStepper() {
  const { t } = useTranslation();
  const [rest, setRest] = useSetting('training.restDefault');
  return (
    <Stepper
      label={t('settings.item.restDefault.title')}
      value={minutesText(rest)}
      labels={{ less: t('plan.less'), more: t('plan.more') }}
      onChange={(by) => setRest(Math.min(LONGEST_REST_S, Math.max(0, rest + by * REST_STEP_S)))}
    />
  );
}
