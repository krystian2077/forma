import type { FakeServer } from '@/features/sync/testing/fakeServer';
import { createSqliteWorkoutRepository } from '@/features/workout';
import { payloadOf, tableOf } from '@/platform/db/rows';

import {
  begin,
  EXERCISE,
  saveSet,
  SESSION,
  sessionOnServer,
  sessionRow,
  twoPhones,
  type Phone,
} from './testing/twoPhones';

describe('workouts on two phones in the wild', () => {
  const createRandom = (seed: number) => {
    let state = seed;
    return (below: number) => {
      state = (Math.imul(state ^ (state >>> 15), state | 1) + 0x6d2b79f5) | 0;
      return ((state ^ (state >>> 7)) >>> 0) % below;
    };
  };
  const TRAINING = ['sessions', 'session_exercises', 'sets'] as const;

  /** What both phones and the server must agree on; totals are each phone's own sums. */
  const trainingOf = (phone: Phone) =>
    Object.fromEntries(
      TRAINING.flatMap((table) =>
        phone.db
          .select()
          .from(tableOf(table))
          .all()
          .filter(({ deleted_at }) => deleted_at === null)
          .map((row) => {
            const { total_volume_g, total_sets, ...rest } = payloadOf(table, row);
            return [`${table}/${row.id}`, rest] as const;
          }),
      ),
    );
  const onServer = (server: FakeServer) =>
    Object.fromEntries(
      Object.entries(server.content())
        .filter(([key]) => TRAINING.some((table) => key.startsWith(`${table}/`)))
        .map(([key, content]) => {
          const { total_volume_g, total_sets, ...rest } = content as Record<string, unknown>;
          return [key, rest];
        }),
    );

  /** Once the server knew the workout ended, it never runs again. */
  const watchEnd = (server: FakeServer, ended: Set<string>) => {
    const status = sessionOnServer(server)?.['status'];
    if (status === 'finished' || status === 'discarded') ended.add(String(status));
    if (ended.size > 0) expect(status).not.toBe('active');
  };

  it.each(Array.from({ length: 40 }, (_, index) => index + 1))(
    'agree, and no ended workout runs again (seed %s)',
    async (seed) => {
      const random = createRandom(seed * 104_729);
      const { server, phone, tablet } = twoPhones();
      const devices = [phone, tablet];
      const skews = [random(3_000) - 1_500, random(3_000) - 1_500];
      server.pageSize = 4;
      const ended = new Set<string>();
      begin(phone);
      let setCount = 0;

      const steps: ((device: Phone) => void | Promise<unknown>)[] = [
        (device) => {
          const status = device.sessions.find(SESSION)?.status;
          const free = device.sessions.setsOf(SESSION).length;
          if (status) saveSet(device, `set${(setCount += 1)}`, [free + random(2), 40 + random(5)]);
        },
        (device) => {
          const [one] = device.sessions.setsOf(SESSION);
          if (!one) return;
          device.local.remove('sets', one.id);
          device.sessions.refreshTotals(EXERCISE);
        },
        (device) => {
          if (device.sessions.find(SESSION)?.status !== 'active') return;
          const status = random(4) === 0 ? 'discarded' : 'finished';
          createSqliteWorkoutRepository(device.local).close(SESSION, status, new Date(5_000));
        },
        (device) => {
          if (!device.sessions.find(SESSION)) return;
          device.local.save('sessions', SESSION, { ...sessionRow(device), note: `n${random(99)}` });
        },
        (device) => device.sync(),
        (device) => device.sync(),
        (device) =>
          void device.faults.push((['before', 'after', null] as const)[random(3)] ?? null),
      ];

      for (let i = 0; i < 70; i += 1) {
        server.now += random(300);
        devices.forEach((device, index) => device.setTime(server.now + (skews[index] ?? 0)));
        await steps[random(steps.length)]?.(devices[random(2)] ?? phone);
        watchEnd(server, ended);
      }

      for (const device of devices) device.faults.length = 0;
      server.now += 10_000;
      for (let i = 0; i < 3; i += 1) for (const device of devices) await device.sync();
      expect(trainingOf(phone)).toEqual(onServer(server));
      expect(trainingOf(tablet)).toEqual(onServer(server));
      expect(phone.sessions.find(SESSION)).toEqual(tablet.sessions.find(SESSION));
      expect([...phone.entries(), ...tablet.entries()]).toEqual([]);
    },
  );
});
