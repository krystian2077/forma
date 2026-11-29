import { plans } from '@/platform/db/schema/plan';

import { plan, setClocks, setUp } from '../testing/createDevice';

describe('sending', () => {
  it('delivers an edit to the other device and empties the outbox', async () => {
    const { phone, tablet } = setUp();
    phone.savePlan('p', 'A');
    expect(await phone.sync()).toBe('Done');
    expect(await tablet.sync()).toBe('Done');
    expect(tablet.planName('p')).toBe('A');
    expect(phone.entries()).toEqual([]);
    expect(tablet.entries()).toEqual([]);
  });

  it('puts parents before children whatever was edited last', () => {
    const { phone } = setUp();
    const { local, store } = phone;
    const day = { created_at: 1, plan_id: 'p', name: 'D', weekdays: [], position: 0 };
    local.save('plan_days', 'd', day);
    phone.savePlan('p', 'A');
    local.save('settings', 's', { created_at: 1, key: 'k', value: 1 });
    expect(store.outgoing(200).map(({ id }) => id)).toEqual(['s', 'p', 'd']);
  });

  it('splits a long outbox into batches', async () => {
    const { server, phone } = setUp();
    for (let i = 0; i < 450; i += 1) phone.savePlan(`p${i}`, 'A');
    expect(await phone.sync()).toBe('Done');
    expect(server.batches.map(({ length }) => length)).toEqual([200, 200, 50]);
  });

  it('keeps an edit made while the previous one was being sent', async () => {
    const { server, phone } = setUp();
    phone.savePlan('p', 'A');
    let isFirst = true;
    phone.connection.onRequest = () => {
      if (isFirst) phone.savePlan('p', 'B');
      isFirst = false;
    };
    setClocks(server, 2_000, [phone]);
    await phone.sync();
    expect(phone.planName('p')).toBe('B');
    expect(server.content()).toMatchObject({ 'plans/p': { name: 'B' } });
  });

  it('repeats safely after a lost answer', async () => {
    const { server, phone } = setUp();
    phone.savePlan('p', 'A');
    phone.faults.push('after');
    expect(await phone.sync()).toBe('Offline');
    expect(phone.entries()).toHaveLength(1);
    expect(await phone.sync()).toBe('Done');
    expect(server.content()).toMatchObject({ 'plans/p': { name: 'A' } });
    expect(phone.entries()).toEqual([]);
  });

  it('parks a refused change, sends the rest, and tries again after the next edit', async () => {
    const { server, phone } = setUp();
    server.refusedIds.add('bad');
    phone.savePlan('bad', 'A');
    phone.savePlan('good', 'A');
    expect(await phone.sync()).toBe('Done');
    expect(phone.entries()).toMatchObject([{ id: 'bad', parked: 'invalid_payload' }]);
    expect(phone.store.outgoing(200)).toEqual([]);
    server.refusedIds.clear();
    phone.savePlan('bad', 'B');
    await phone.sync();
    expect(phone.entries()).toEqual([]);
    expect(server.content()).toMatchObject({ 'plans/bad': { name: 'B' } });
  });

  it('finds the one change that makes a whole batch unreadable', async () => {
    const { server, phone } = setUp();
    server.unreadableIds.add('p7');
    for (let i = 0; i < 30; i += 1) phone.savePlan(`p${i}`, 'A');
    expect(await phone.sync()).toBe('Done');
    expect(phone.entries()).toMatchObject([{ id: 'p7', parked: 'unreadable' }]);
    expect(Object.keys(server.content())).toHaveLength(29);
  });

  it.each(['Offline', 'ServerFailed', 'SignedOut'] as const)(
    'stops at %s and keeps everything',
    async (error) => {
      const { phone } = setUp();
      phone.savePlan('p', 'A');
      phone.connection.error = error;
      expect(await phone.sync()).toBe(error);
      expect(phone.entries()).toHaveLength(1);
    },
  );

  it('does not spin when the server answers nothing about the changes', async () => {
    const { server, phone } = setUp();
    phone.savePlan('p', 'A');
    server.receive = () => [];
    expect(await phone.sync()).toBe('ServerFailed');
    expect(server.batches).toHaveLength(1);
  });
});

describe('receiving', () => {
  const record = (changes: object = {}) => ({
    table: 'plans' as const,
    id: 'p',
    version: 1,
    updatedAt: 1_000,
    deletedAt: null,
    payload: plan('Server'),
    ...changes,
  });

  it('takes the version of the server when nothing waits to be sent', () => {
    const { phone } = setUp();
    phone.savePlan('p', 'Phone');
    phone.store.settle(phone.entries().map(({ seq }) => ({ seq, kind: 'drop' })));
    // Older than the local one: the server cut a clock that ran ahead.
    phone.store.apply([record({ updatedAt: 500 })]);
    expect(phone.planName('p')).toBe('Server');
    expect(phone.db.select().from(plans).get()).toMatchObject({ updated_at: 500, version: 1 });
  });

  it.each([
    [1_001, 'Server', 0],
    [1_000, 'Phone', 1],
    [999, 'Phone', 1],
  ])('an edit from 1000 meets a version from %s: %s stays', (updatedAt, winner, waiting) => {
    const { phone } = setUp();
    phone.savePlan('p', 'Phone');
    phone.store.apply([record({ updatedAt })]);
    expect(phone.planName('p')).toBe(winner);
    expect(phone.entries()).toHaveLength(waiting);
  });

  it('removes on this phone what was removed elsewhere, and only once', async () => {
    const { server, phone, tablet } = setUp();
    phone.savePlan('p', 'A');
    await phone.sync();
    await tablet.sync();
    setClocks(server, 2_000, [phone]);
    phone.local.remove('plans', 'p');
    await phone.sync();
    await tablet.sync();
    expect(tablet.planName('p')).toBeUndefined();
    expect(tablet.entries()).toEqual([]);
  });

  it('ignores the removal of something it never had', () => {
    const { phone } = setUp();
    phone.store.apply([record({ deletedAt: 1_000, payload: null })]);
    expect(phone.db.select().from(plans).all()).toEqual([]);
  });

  it('skips a record this version of the app cannot store instead of failing forever', () => {
    const { phone } = setUp();
    const incomplete = record({ id: 'x', payload: { created_at: 1 } });
    const unknown = record({ id: 'y', table: 'from_the_future' });
    phone.store.apply([incomplete, unknown, record()]);
    expect(phone.db.select().from(plans).all()).toMatchObject([{ id: 'p' }]);
  });

  it('tells screens about changed tables only', () => {
    const { phone } = setUp();
    const heard: string[][] = [];
    phone.local.subscribe((tables) => heard.push([...tables]));
    phone.store.apply([record()]);
    phone.store.apply([]);
    expect(heard).toEqual([['plans']]);
  });

  it('reads page after page', async () => {
    const { server, phone, tablet } = setUp();
    server.pageSize = 30;
    for (let i = 0; i < 100; i += 1) phone.savePlan(`p${i}`, 'A');
    await phone.sync();
    expect(await tablet.sync()).toBe('Done');
    expect(tablet.content()).toEqual(server.content());
  });
});
