import { createApi } from '@forma/api';

import { err, ok } from '@/core/domain/Result';

import { createApiAccountGateway } from './apiAccountGateway';

const credential = {
  identityToken: 'identity',
  authorizationCode: 'code',
  nonce: 'a-nonce-that-is-long-enough',
  fullName: 'Ada',
};

const gatewayAnswering = (answer: (request: Request) => Promise<Response>) =>
  createApiAccountGateway(
    createApi({ baseUrl: 'https://api.example', accessToken: () => undefined, fetch: answer }),
  );

const failing = (status: number) =>
  gatewayAnswering(() =>
    Promise.resolve(Response.json({ error: { code: 'x', message: 'x' } }, { status })),
  );

const offline = () => gatewayAnswering(() => Promise.reject(new TypeError('Network failed')));

describe('the account gateway', () => {
  it('translates the answer of the server', async () => {
    const body = {
      access: 'a',
      refresh: 'r',
      is_new: true,
      user: { id: 'u', display_name: 'Ada', email_relay: '', created_at: '2026-11-29T00:00:00Z' },
    };
    const gateway = gatewayAnswering(() => Promise.resolve(Response.json(body)));
    expect(await gateway.signIn(credential)).toEqual(
      ok({
        account: { userId: 'u', displayName: 'Ada', isNew: true },
        tokens: { access: 'a', refresh: 'r' },
      }),
    );
  });

  it.each([
    [401, 'Refused'],
    [422, 'Refused'],
    [429, 'ServerFailed'],
    [503, 'ServerFailed'],
  ] as const)('reports %s at sign-in as %s', async (status, error) => {
    expect(await failing(status).signIn(credential)).toEqual(err(error));
  });

  it('gives a new pair of tokens for the old one', async () => {
    const sent: unknown[] = [];
    const gateway = gatewayAnswering(async (request) => {
      sent.push(await request.json());
      return Response.json({ access: 'a2', refresh: 'r2' });
    });
    expect(await gateway.refresh('r1')).toEqual(ok({ access: 'a2', refresh: 'r2' }));
    expect(sent).toEqual([{ refresh: 'r1' }]);
  });

  it('does not take a page of a captive portal for new tokens', async () => {
    const gateway = gatewayAnswering(() => Promise.resolve(Response.json({ hello: 'wifi' })));
    expect(await gateway.refresh('r1')).toEqual(err('ServerFailed'));
    expect((await gateway.signIn(credential)).ok).toBe(false);
  });

  // Refused throws tokens away, so only a plain "no" from the server may mean it.
  it.each([
    [401, 'Refused'],
    [400, 'ServerFailed'],
    [403, 'ServerFailed'],
    [404, 'ServerFailed'],
    [422, 'ServerFailed'],
    [429, 'ServerFailed'],
    [500, 'ServerFailed'],
  ] as const)('reports %s at a refresh as %s', async (status, error) => {
    expect(await failing(status).refresh('r1')).toEqual(err(error));
  });

  it('reports a failed connection as offline', async () => {
    expect(await offline().signIn(credential)).toEqual(err('Offline'));
    expect(await offline().refresh('r1')).toEqual(err('Offline'));
  });

  it('signs out with the given token, quietly when offline', async () => {
    const sent: (string | null)[] = [];
    const gateway = gatewayAnswering((request) => {
      sent.push(request.headers.get('Authorization'));
      return Promise.resolve(new Response(null, { status: 204 }));
    });
    await gateway.signOut('a');
    expect(sent).toEqual(['Bearer a']);
    await expect(offline().signOut('a')).resolves.toBeUndefined();
  });
});
