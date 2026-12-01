import { useEffect, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import { useSetting } from '@/features/settings';
import { expoNotifier } from '@/platform/notifications/expoNotifier';

import type { RestTimer } from './RestTimer';

const NAME = 'rest';

/** A phone that refuses to ring must not stop a workout. */
const quietly = (work: Promise<void>) => void work.catch(() => undefined);

/**
 * Rings at the end of the rest when the phone is locked; only for those who turned it on. While the
 * app is in front of the eyes iOS does not show it: there the phone vibrates.
 */
export function useRestAlarm(timer: RestTimer, next: string): void {
  const { t } = useTranslation();
  const [isOn] = useSetting('training.restNotification');
  const view = useSyncExternalStore(timer.subscribe, timer.view);
  const endsAt = view?.endsAt ?? null;
  const title = t('workout.rest.over');
  useEffect(() => {
    if (!isOn) return;
    if (endsAt === null) quietly(expoNotifier.silence(NAME));
    else quietly(expoNotifier.ringOnce({ name: NAME, title, body: next, at: new Date(endsAt) }));
  }, [isOn, endsAt, title, next]);
  useEffect(() => {
    if (!isOn) quietly(expoNotifier.silence(NAME));
  }, [isOn]);
}
