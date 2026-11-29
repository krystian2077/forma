import type { SyncStore } from '../application/ports';
import { setUp, type Device } from '../testing/createDevice';

describe('a killed app', () => {
  const METHODS = ['settle', 'apply', 'moveCursor', 'finishPull', 'requeueEverything'] as const;

  /** Dies at the given call, either just before it or just after its transaction. */
  function dieAt(store: SyncStore, dying: number, isAfter: boolean): SyncStore {
    let calls = 0;
    return new Proxy(store, {
      get(target, name: keyof SyncStore) {
        const method = target[name].bind(target) as (...args: unknown[]) => unknown;
        if (!METHODS.some((known) => known === name)) return method;
        return (...args: unknown[]) => {
          calls += 1;
          if (calls === dying && !isAfter) throw new Error('killed');
          const result = method(...args);
          if (calls === dying) throw new Error('killed');
          return result;
        };
      },
    });
  }

  const moments = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((step) => [
    [step, false] as const,
    [step, true] as const,
  ]);

  it.each(moments)('loses nothing at step %s (after its transaction: %s)', async (step, after) => {
    const { server, phone, tablet } = setUp();
    server.pageSize = 2;
    for (const id of ['a', 'b', 'c']) tablet.savePlan(id, 'Tablet');
    await tablet.sync();
    phone.savePlan('p', 'Phone');
    await phone.syncWith(dieAt(phone.store, step, after)).catch(() => undefined);
    expect(await phone.sync()).toBe('Done');
    await tablet.sync();
    const everything = ['plans/a', 'plans/b', 'plans/c', 'plans/p'];
    expect(Object.keys(server.content())).toEqual(everything);
    expect(phone.content()).toEqual(server.content());
    expect(tablet.content()).toEqual(server.content());
  });

  it.each(moments)('survives a restore at step %s (after: %s)', async (step, after) => {
    const { server, phone } = setUp();
    const restore = server.backUp();
    for (const id of ['a', 'b', 'c']) phone.savePlan(id, 'A');
    await phone.sync();
    restore();
    await phone.syncWith(dieAt(phone.store, step, after)).catch(() => undefined);
    expect(await phone.sync()).toBe('Done');
    expect(Object.keys(server.content())).toHaveLength(3);
    expect(phone.content()).toEqual(server.content());
  });
});

describe('two devices in the wild', () => {
  // A small generator with a seed, so that a failure can be repeated.
  const createRandom = (seed: number) => {
    let state = seed;
    return (below: number) => {
      state = (Math.imul(state ^ (state >>> 15), state | 1) + 0x6d2b79f5) | 0;
      const mixed = (state ^ (state >>> 7)) >>> 0;
      return mixed % below;
    };
  };

  const seeds = Array.from({ length: 60 }, (_, index) => index + 1);

  it.each(seeds)('end up with the same data (seed %s)', async (seed) => {
    const random = createRandom(seed * 7919);
    const { server, phone, tablet } = setUp();
    const devices = [phone, tablet];
    const skews = [random(5_000) - 2_500, random(5_000) - 2_500];
    server.pageSize = 3;
    let restore: (() => void) | null = null;

    const steps: ((device: Device) => void | Promise<unknown>)[] = [
      (device) => device.savePlan(`p${random(6)}`, `v${random(1_000)}`),
      (device) => device.savePlan(`p${random(6)}`, `v${random(1_000)}`),
      (device) => device.local.remove('plans', `p${random(6)}`),
      (device) => device.sync(),
      (device) => device.sync(),
      (device) => void device.faults.push((['before', 'after', null] as const)[random(3)] ?? null),
      () => {
        if (random(6) === 0) restore = server.backUp();
      },
      () => {
        if (random(8) === 0) restore?.();
      },
    ];

    for (let i = 0; i < 80; i += 1) {
      server.now += random(400);
      devices.forEach((device, index) => device.setTime(server.now + (skews[index] ?? 0)));
      const device = devices[random(2)] ?? phone;
      await steps[random(steps.length)]?.(device);
    }

    for (const device of devices) device.faults.length = 0;
    server.now += 10_000;
    for (let i = 0; i < 3; i += 1) for (const device of devices) await device.sync();
    expect(phone.content()).toEqual(server.content());
    expect(tablet.content()).toEqual(server.content());
    expect([...phone.entries(), ...tablet.entries()]).toEqual([]);
  });
});
