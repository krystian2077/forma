import { createApi } from '@forma/api';

import { err, ok } from '@/core/domain/Result';

import type { OutgoingChange } from '../application/ports';
import { createApiSyncGateway } from './apiSyncGateway';

function gatewayAnswering(answer: () => Promise<Response>) {
  const sent: Request[] = [];
  const api = createApi({
    baseUrl: 'https://api.example',
    accessToken: () => 'token',
    fetch: (request) => {
      sent.push(request);
      return answer();
    },
  });
  return { gateway: createApiSyncGateway(api), sent };
}

const answering = (body: unknown, status = 200) =>
  gatewayAnswering(() => Promise.resolve(Response.json(body, { status })));
const failing = (status: number, code = 'x') => answering({ error: { code, message: '' } }, status);
const offline = () => gatewayAnswering(() => Promise.reject(new TypeError('Network failed')));

const change = (seq: number, changes: Partial<OutgoingChange> = {}): OutgoingChange => ({
  seq,
  table: 'plans',
  id: 'p',
  op: 'upsert',
  updatedAt: 5,
  payload: { name: 'A' },
  ...changes,
});

describe('push', () => {
  it('sends the changes in the form of the API', async () => {
    const { gateway, sent } = answering({ accepted: [], rejected: [] });
    await gateway.push([change(1), change(2, { op: 'delete', payload: null })]);
    expect(await sent[0]?.json()).toEqual({
      changes: [
        { table: 'plans', id: 'p', op: 'upsert', updated_at: 5, payload: { name: 'A' } },
        { table: 'plans', id: 'p', op: 'delete', updated_at: 5, payload: null },
      ],
    });
  });

  it('finds the change by its place, because one record may be sent twice', async () => {
    const ref = { table: 'plans', id: 'p' };
    const { gateway } = answering({
      accepted: [{ ...ref, index: 2 }],
      rejected: [
        { ...ref, index: 0, code: 'stale' },
        { ...ref, index: 1, code: 'missing_parent' },
      ],
    });
    expect(await gateway.push([change(10), change(11), change(12)])).toEqual(
      ok([
        { seq: 12, kind: 'drop' },
        { seq: 10, kind: 'drop' },
        { seq: 11, kind: 'park', reason: 'missing_parent' },
      ]),
    );
  });

  it('parks a change the account has no room for, so it shows among the stuck ones', async () => {
    const { gateway } = answering({
      accepted: [],
      rejected: [{ table: 'plans', id: 'p', index: 0, code: 'quota' }],
    });
    expect(await gateway.push([change(7)])).toEqual(
      ok([{ seq: 7, kind: 'park', reason: 'quota' }]),
    );
  });

  it.each([
    [400, 'BatchRefused'],
    [413, 'BatchRefused'],
    [422, 'BatchRefused'],
    [401, 'SignedOut'],
    [429, 'ServerFailed'],
    [500, 'ServerFailed'],
  ] as const)('reports %s as %s', async (status, error) => {
    expect(await failing(status).gateway.push([change(1)])).toEqual(err(error));
  });

  it('reports a failed connection', async () => {
    expect(await offline().gateway.push([change(1)])).toEqual(err('Offline'));
  });
});

describe('pull', () => {
  const page = {
    changes: [
      {
        table: 'plans',
        id: 'p',
        server_seq: 4,
        version: 2,
        updated_at: 5,
        deleted_at: 6,
        payload: null,
      },
    ],
    cursor: 'next',
    has_more: true,
  };

  it('translates a page', async () => {
    const { gateway, sent } = answering(page);
    const record = {
      table: 'plans',
      id: 'p',
      version: 2,
      updatedAt: 5,
      deletedAt: 6,
      payload: null,
    };
    expect(await gateway.pull('before')).toEqual(
      ok({ records: [record], cursor: 'next', hasMore: true }),
    );
    expect(sent[0]?.url).toBe('https://api.example/api/v1/sync/pull?cursor=before');
  });

  it('starts without a cursor', async () => {
    const { gateway, sent } = answering(page);
    await gateway.pull(null);
    expect(sent[0]?.url).toBe('https://api.example/api/v1/sync/pull');
  });

  it.each([
    [410, 'server_restored', 'ServerRestored'],
    [410, 'cursor_expired', 'CursorExpired'],
    [401, 'unauthorized', 'SignedOut'],
    [422, 'invalid', 'ServerFailed'],
    [503, 'x', 'ServerFailed'],
  ] as const)('reports %s %s as %s', async (status, code, error) => {
    expect(await failing(status, code).gateway.pull(null)).toEqual(err(error));
  });

  it('reports a failed connection, also when the answer breaks off', async () => {
    expect(await offline().gateway.pull(null)).toEqual(err('Offline'));
    const { gateway } = gatewayAnswering(() =>
      Promise.resolve(
        new Response('{"changes":', { headers: { 'Content-Type': 'application/json' } }),
      ),
    );
    expect(await gateway.pull(null)).toEqual(err('Offline'));
  });

  // A captive portal in a gym answers 200 with its own page.
  it('does not take a page of somebody else for an empty answer', async () => {
    const { gateway } = answering({ hello: 'wifi' });
    expect((await gateway.pull(null)).ok).toBe(false);
  });
});
