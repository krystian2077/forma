import { bodyMeasurements } from '@/platform/db/schema/wellbeing';

import { runCycle, SLICE_SIZE } from '../application/syncCycle';
import { plan, setClocks, setUp } from '../testing/createDevice';

describe('a restored server', () => {
  it('gets everything back, deletions included, and nothing is lost', async () => {
    const { server, phone, tablet } = setUp();
    phone.savePlan('old', 'A');
    phone.savePlan('removed', 'A');
    await phone.sync();
    const restore = server.backUp();
    setClocks(server, 2_000, [phone, tablet]);
    phone.local.remove('plans', 'removed');
    phone.savePlan('new', 'A');
    await phone.sync();
    restore();
    expect(await phone.sync()).toBe('Done');
    await tablet.sync();
    expect(Object.keys(server.content())).toEqual(['plans/new', 'plans/old']);
    expect(tablet.content()).toEqual(server.content());
  });

  it('never sees measurements from Apple Health', async () => {
    const { server, phone } = setUp();
    phone.db
      .insert(bodyMeasurements)
      .values({ id: 'm', created_at: 1, updated_at: 1, date: '2026-11-29', source: 'health_local' })
      .run();
    phone.savePlan('p', 'A');
    const restore = server.backUp();
    await phone.sync();
    restore();
    server.pageSize = 1;
    expect(await phone.sync()).toBe('Done');
    expect(Object.keys(server.content())).toEqual(['plans/p']);
  });

  it('does not make the phone spin when it keeps answering the same', async () => {
    const { server, phone } = setUp();
    server.page = () => 'ServerRestored';
    expect(await phone.sync()).toBe('ServerRestored');
  });
});

describe('an expired cursor', () => {
  const expire = async () => {
    const world = setUp();
    const { server, phone, tablet } = world;
    for (const id of ['kept', 'gone']) phone.savePlan(id, 'A');
    await phone.sync();
    await tablet.sync();
    setClocks(server, 2_000, [phone, tablet]);
    phone.local.remove('plans', 'gone');
    await phone.sync();
    server.purgeDeleted();
    return world;
  };

  it('drops what the server no longer has, except what waits to be sent', async () => {
    const { tablet } = await expire();
    tablet.savePlan('unsent', 'A');
    tablet.faults.push('before');
    await tablet.sync();
    expect(await tablet.sync()).toBe('Done');
    expect(Object.keys(tablet.content())).toEqual(['plans/kept', 'plans/unsent']);
  });

  it('keeps a change the server refuses', async () => {
    const { server, tablet } = await expire();
    server.refusedIds.add('parked');
    tablet.savePlan('parked', 'A');
    expect(await tablet.sync()).toBe('Done');
    expect(Object.keys(tablet.content())).toEqual(['plans/kept', 'plans/parked']);
  });

  it('keeps measurements from Apple Health', async () => {
    const { tablet } = await expire();
    tablet.db
      .insert(bodyMeasurements)
      .values({ id: 'm', created_at: 1, updated_at: 1, date: '2026-11-29', source: 'health_local' })
      .run();
    await tablet.sync();
    expect(tablet.db.select().from(bodyMeasurements).all()).toHaveLength(1);
  });

  it('sweeps only after the last page, also when the app was killed between pages', async () => {
    const { server, tablet } = await expire();
    server.pageSize = 1;
    tablet.faults.push(null, null, 'before');
    server.now = 3_000;
    for (const id of ['x', 'y']) server.receive([incoming(id)]);
    expect(await tablet.sync()).toBe('Offline');
    expect(Object.keys(tablet.content())).toContain('plans/gone');
    expect(await tablet.sync()).toBe('Done');
    expect(Object.keys(tablet.content())).toEqual(['plans/kept', 'plans/x', 'plans/y']);
  });

  it('does not trust what it saw during an earlier, abandoned pull', async () => {
    const { server, phone } = await expire();
    phone.store.startOver();
    phone.store.apply([
      { ...incoming('kept'), version: 1, deletedAt: null },
      { ...incoming('lost'), version: 1, deletedAt: null },
    ]);
    phone.store.startOver();
    expect(await phone.sync()).toBe('Done');
    expect(Object.keys(phone.content())).toEqual(Object.keys(server.content()));
  });

  it('after a finished sweep the next pull deletes nothing more', async () => {
    const { tablet } = await expire();
    await tablet.sync();
    tablet.savePlan('p', 'A');
    tablet.store.settle(tablet.entries().map(({ seq }) => ({ seq, kind: 'drop' })));
    await tablet.sync();
    expect(Object.keys(tablet.content())).toContain('plans/p');
  });
});

const incoming = (id: string) => ({
  seq: 1,
  table: 'plans' as const,
  id,
  op: 'upsert' as const,
  updatedAt: 1,
  payload: plan('A'),
});

describe('signing out during a cycle', () => {
  it.each([1, 2])('stops after request %s and leaves the data alone', async (stopAt) => {
    const { phone, tablet } = setUp();
    tablet.savePlan('t', 'A');
    await tablet.sync();
    phone.savePlan('p', 'A');
    let requests = 0;
    phone.connection.onRequest = () => {
      requests += 1;
      if (requests === stopAt) phone.stop();
    };
    expect(await phone.sync()).toBe('Stopped');
    expect(requests).toBe(stopAt);
    expect(phone.planName('t')).toBeUndefined();
    expect(phone.entries()).toHaveLength(stopAt === 1 ? 1 : 0);
  });
});

describe('signing out while a page is being applied', () => {
  it('stops at the next breath and repeats the page another time', async () => {
    const { phone, tablet } = setUp();
    for (let i = 0; i < 60; i += 1) tablet.savePlan(`p${i}`, 'A');
    await tablet.sync();
    let isStopped = false;
    const outcome = await runCycle({
      store: phone.store,
      gateway: phone.connection.gateway,
      breathe: () => Promise.resolve(void (isStopped = true)),
      isStopped: () => isStopped,
    });
    expect(outcome).toBe('Stopped');
    expect(Object.keys(phone.content())).toHaveLength(SLICE_SIZE);
    expect(phone.store.cursor()).toBeNull();
    await phone.sync();
    expect(phone.content()).toEqual(tablet.content());
  });
});
