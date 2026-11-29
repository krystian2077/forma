import { createApi } from '@forma/api';

import { err, ok } from '@/core/domain/Result';

import { createApiAccountGateway } from './apiAccountGateway';

const credential = {
  identityToken: 'identity',
  authorizationCode: 'code',
  nonce: 'a-nonce-that-is-long-enough',
  fullName: 'Ada',
};

const gatewayAnswering = (answer: () => Promise<Response>) =>
  createApiAccountGateway(
    createApi({ baseUrl: 'https://api.example', accessToken: () => undefined, fetch: answer }),
  );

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
  ] as const)('reports %s as %s', async (status, error) => {
    const body = { error: { code: 'x', message: 'x' } };
    const gateway = gatewayAnswering(() => Promise.resolve(Response.json(body, { status })));
    expect(await gateway.signIn(credential)).toEqual(err(error));
  });

  it('reports a failed connection as offline', async () => {
    const gateway = gatewayAnswering(() => Promise.reject(new TypeError('Network failed')));
    expect(await gateway.signIn(credential)).toEqual(err('Offline'));
  });
});
