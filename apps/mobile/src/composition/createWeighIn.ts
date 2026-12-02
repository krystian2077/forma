import type { Clock } from '@/core/application/Clock';
import { WeighInAlarm, type Alarms, type BodyWeight } from '@/features/profile';
import type { SettingsStore } from '@/features/settings';
import { i18n } from '@/platform/i18n/i18n';

interface Dependencies {
  readonly weights: BodyWeight;
  readonly settings: SettingsStore;
  readonly clock: Clock;
  readonly alarms: Alarms;
  readonly onCrash: (error: unknown) => void;
}

/** The morning weight follows its setting, and the measurements of the person. */
export function createWeighIn({
  weights,
  settings,
  clock,
  alarms,
  onCrash,
}: Dependencies): WeighInAlarm {
  const alarm = new WeighInAlarm({
    weights,
    at: () => settings.get('body.weighIn'),
    alarms,
    now: () => clock.now(),
    title: () => i18n.t('me.weighInTitle'),
    onCrash,
  });
  let was = settings.get('body.weighIn');
  settings.subscribe(() => {
    const now = settings.get('body.weighIn');
    if (now === was) return;
    was = now;
    alarm.refresh();
  });
  return alarm;
}
