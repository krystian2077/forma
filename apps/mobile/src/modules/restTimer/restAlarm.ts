import type { useSettings } from '@/features/settings';
import type { WorkoutStore } from '@/features/workout';
import { i18n } from '@/platform/i18n/i18n';
import { expoNotifier } from '@/platform/notifications/expoNotifier';

const NAME = 'rest';

/** A phone that refuses to ring must not stop a workout. */
const quietly = (work: Promise<void>) => void work.catch(() => undefined);

function nextOf(store: WorkoutStore): string {
  const view = store.view();
  const row = view?.rows.find(({ state }) => state === 'active');
  if (!view || !row) return view?.nextName ?? '';
  return i18n.t('workout.rest.next', { name: view.exercise.name, number: row.label });
}

/**
 * Rings at the end of the rest when the phone is locked; only for those who turned it on. While the
 * app is in front of the eyes iOS does not show it: there the phone vibrates.
 */
export function alarmFor(
  endsAt: number | null,
  store: WorkoutStore,
  settings: ReturnType<typeof useSettings>,
): void {
  if (endsAt === null || !settings.get('training.restNotification')) {
    quietly(expoNotifier.silence(NAME));
    return;
  }
  const title = i18n.t('workout.rest.over');
  quietly(expoNotifier.ringOnce({ name: NAME, title, body: nextOf(store), at: new Date(endsAt) }));
}
