import {
  cancelAllScheduledNotificationsAsync,
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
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

export interface Alarm {
  readonly name: string;
  readonly title: string;
  readonly body: string;
  readonly at: Date;
}

const DAYS = 7;
/** Rings once and belongs to the workout, not to the weekly schedule. */
const ONCE = 'once:';

/** Local notifications only: nothing is registered with a server and nothing is sent. */
export const expoNotifier = {
  isAllowed: async (): Promise<boolean> => (await getPermissionsAsync()).granted,
  ask: async (): Promise<boolean> =>
    (
      await requestPermissionsAsync({
        ios: { allowAlert: true, allowSound: true, allowBadge: false },
      })
    ).granted,
  /** Somebody signed out. */
  clear: (): Promise<void> => cancelAllScheduledNotificationsAsync(),
  /** The same name again replaces the one before. */
  ringOnce: async ({ name, title, body, at }: Alarm): Promise<void> => {
    await scheduleNotificationAsync({
      identifier: `${ONCE}${name}`,
      content: { title, body, sound: 'default' },
      trigger: { type: SchedulableTriggerInputTypes.DATE, date: at },
    });
  },
  silence: (name: string): Promise<void> => cancelScheduledNotificationAsync(`${ONCE}${name}`),
  async replace(triggers: readonly Trigger[]): Promise<void> {
    const before = await getAllScheduledNotificationsAsync();
    for (const { identifier } of before) {
      if (!identifier.startsWith(ONCE)) await cancelScheduledNotificationAsync(identifier);
    }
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
