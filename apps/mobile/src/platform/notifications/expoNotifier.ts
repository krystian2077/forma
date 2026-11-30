import {
  cancelAllScheduledNotificationsAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
} from 'expo-notifications';

interface Trigger {
  readonly id: string;
  readonly title: string;
  readonly weekday: number;
  readonly hour: number;
  readonly minute: number;
}

const DAYS = 7;

/** Local notifications only: nothing is registered with a server and nothing is sent. */
export const expoNotifier = {
  isAllowed: async (): Promise<boolean> => (await getPermissionsAsync()).granted,
  ask: async (): Promise<boolean> =>
    (
      await requestPermissionsAsync({
        ios: { allowAlert: true, allowSound: true, allowBadge: false },
      })
    ).granted,
  async replace(triggers: readonly Trigger[]): Promise<void> {
    await cancelAllScheduledNotificationsAsync();
    for (const { id, title, weekday, hour, minute } of triggers) {
      await scheduleNotificationAsync({
        identifier: id,
        content: { title },
        trigger: {
          type: SchedulableTriggerInputTypes.WEEKLY,
          // Monday is 1 here; for the phone the week begins with Sunday as 1.
          weekday: (weekday % DAYS) + 1,
          hour,
          minute,
        },
      });
    }
  },
};
