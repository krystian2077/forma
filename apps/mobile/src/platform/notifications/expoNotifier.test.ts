import * as notifications from 'expo-notifications';

import { expoNotifier } from './expoNotifier';

jest.mock('expo-notifications', () => ({
  cancelAllScheduledNotificationsAsync: jest.fn(async () => undefined),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  SchedulableTriggerInputTypes: { WEEKLY: 'weekly' },
  scheduleNotificationAsync: jest.fn(async () => undefined),
}));

const schedule = jest.mocked(notifications.scheduleNotificationAsync);

it.each([
  [1, 2],
  [6, 7],
  [7, 1],
])('day %i of our week is day %i of the phone', async (weekday, expected) => {
  schedule.mockClear();
  await expoNotifier.replace([{ id: 'r', title: 'Kreatyna', weekday, hour: 8, minute: 5 }]);
  expect(notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
  expect(schedule).toHaveBeenCalledWith({
    identifier: 'r',
    content: { title: 'Kreatyna' },
    trigger: { type: 'weekly', weekday: expected, hour: 8, minute: 5 },
  });
});

it('passes on what the system says', async () => {
  const granted = { granted: true } as Awaited<
    ReturnType<typeof notifications.getPermissionsAsync>
  >;
  jest.mocked(notifications.getPermissionsAsync).mockResolvedValue(granted);
  jest
    .mocked(notifications.requestPermissionsAsync)
    .mockResolvedValue({ ...granted, granted: false });
  expect(await expoNotifier.isAllowed()).toBe(true);
  expect(await expoNotifier.ask()).toBe(false);
});
