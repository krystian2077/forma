import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { changeRestSetting, REST_BY_EXERCISE } from '@/core/domain/Rest';
import { useReminderStore } from '@/features/reminders';
import { useSetting } from '@/features/settings';
import { followAccent } from '@/platform/icons/appIcon';

import { IconSquare, ListRow, Stepper, Toggle, type SymbolName } from '@/ui';

import type { FlagKey } from '../domain/catalog';

/** The switches that stand on a screen of their own, with a line of explanation. */
type FlagId =
  | 'keepAwake'
  | 'warmupSets'
  | 'firstSetFromLast'
  | 'reserve'
  | 'nudge'
  | 'liveActivity'
  | 'lastResult'
  | 'returnAfterBreak'
  | 'missedDay'
  | 'exerciseChart'
  | 'dayLine'
  | 'setSaved'
  | 'record'
  | 'restEnd'
  | 'workoutEnd'
  | 'recordEffect'
  | 'saveWorkouts'
  | 'crashReports';

interface FlagRowProps {
  readonly id: FlagId;
  readonly settingKey: FlagKey;
  readonly symbol?: SymbolName;
  readonly color?: string | null;
}

/** "Ikona w kolorze aplikacji" (Wyglad): the icon changes with the switch, after a tap only. */
export function IconRow() {
  const { t } = useTranslation();
  const [isOn, setOn] = useSetting('appearance.iconFollowsAccent');
  const [accent] = useSetting('appearance.accent');
  const title = t('settings.item.iconFollowsAccent.title');
  const change = (next: boolean) => {
    setOn(next);
    void followAccent(accent, next);
  };
  return (
    <ListRow
      title={title}
      subtitle={t('settings.hint.iconFollowsAccent')}
      control={<Toggle accessibilityLabel={title} isOn={isOn} onChange={change} />}
    />
  );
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

const LONGEST_REST_S = 900;

export const minutesText = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function useRestText() {
  const { t } = useTranslation();
  return (rest: number) =>
    rest === REST_BY_EXERCISE ? t('settings.restByExercise') : minutesText(rest);
}

/** Asks the system for its permission first; a switch that could not ring stays off. */
export function RestNotificationRow() {
  const { t } = useTranslation();
  const reminders = useReminderStore();
  const [isOn, setOn] = useSetting('training.restNotification');
  const [isRefused, setRefused] = useState(false);
  const title = t('settings.item.restNotification.title');
  const change = async (next: boolean) => {
    const isAllowed = !next || (await reminders.request());
    setRefused(!isAllowed);
    setOn(next && isAllowed);
  };
  return (
    <ListRow
      title={title}
      subtitle={t(isRefused ? 'settings.restRefused' : 'settings.hint.restNotification')}
      control={
        <Toggle
          accessibilityLabel={title}
          isOn={isOn}
          onChange={(next) => {
            change(next).catch(() => setRefused(true));
          }}
        />
      }
    />
  );
}

/** Used where the plan gives an exercise no rest of its own. */
export function RestStepper() {
  const { t } = useTranslation();
  const [rest, setRest] = useSetting('training.restDefault');
  const text = useRestText();
  return (
    <Stepper
      label={t('settings.item.restDefault.title')}
      value={text(rest)}
      labels={{ less: t('plan.less'), more: t('plan.more') }}
      onChange={(by) => setRest(changeRestSetting(rest, by, LONGEST_REST_S))}
    />
  );
}
