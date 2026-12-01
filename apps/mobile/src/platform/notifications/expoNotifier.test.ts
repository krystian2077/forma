import * as notifications from 'expo-notifications';

import { expoNotifier } from './expoNotifier';

jest.mock('expo-notifications', () => {
  const scheduled = new Map<string, unknown>();
  return {
    scheduled,
    cancelAllScheduledNotificationsAsync: jest.fn(async () => scheduled.clear()),
    cancelScheduledNotificationAsync: jest.fn(async (id: string) => void scheduled.delete(id)),
    getAllScheduledNotificationsAsync: jest.fn(async () =>
      [...scheduled.keys()].map((identifier) => ({ identifier })),
    ),
    getPermissionsAsync: jest.fn(),
    requestPermissionsAsync: jest.fn(),
    SchedulableTriggerInputTypes: { WEEKLY: 'weekly', DATE: 'date' },
    scheduleNotificationAsync: jest.fn(async (one: { identifier: string }) => {
      scheduled.set(one.identifier, one);
    }),
  };
});

const { scheduled } = notifications as unknown as { scheduled: Map<string, unknown> };
const creatine = { id: 'r', title: 'Kreatyna', weekday: 1, hour: 8, minute: 5 };
const rest = { name: 'rest', title: 'Koniec przerwy', body: 'Wiosłowanie', at: new Date(5) };

beforeEach(() => scheduled.clear());

it.each([
  [1, 2],
  [6, 7],
  [7, 1],
])('day %i of our week is day %i of the phone', async (weekday, expected) => {
  await expoNotifier.replace([{ ...creatine, id: 'old' }]);
  await expoNotifier.replace([{ ...creatine, weekday }]);
  expect([...scheduled.values()]).toEqual([
    {
      identifier: 'r',
      content: { title: 'Kreatyna' },
      trigger: { type: 'weekly', weekday: expected, hour: 8, minute: 5 },
    },
  ]);
});

it('the end of a rest rings once and survives a new schedule', async () => {
  await expoNotifier.replace([creatine]);
  await expoNotifier.ringOnce(rest);
  await expoNotifier.replace([]);
  expect([...scheduled.values()]).toEqual([
    {
      identifier: 'once:rest',
      content: { title: 'Koniec przerwy', body: 'Wiosłowanie', sound: 'default' },
      trigger: { type: 'date', date: new Date(5) },
    },
  ]);
  await expoNotifier.silence('rest');
  expect(scheduled.size).toBe(0);
});

it('after signing out nothing is left, not even a rest', async () => {
  await expoNotifier.replace([creatine]);
  await expoNotifier.ringOnce(rest);
  await expoNotifier.clear();
  expect(scheduled.size).toBe(0);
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
