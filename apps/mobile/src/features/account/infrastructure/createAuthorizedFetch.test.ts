import { createApi } from '@forma/api';

import { err } from '@/core/domain/Result';

import { AuthSession } from '../application/AuthSession';
import { createFakeGateway, createFakeStore, signedIn } from '../testing/fakes';
import { createAuthorizedFetch } from './createAuthorizedFetch';

function setUp(accepts: (token: string) => boolean) {
  const { gateway, answerWith } = createFakeGateway();
  const session = new AuthSession(createFakeStore().store, gateway);
  session.start(signedIn());
  const sent: { token: string; body: unknown }[] = [];
  const server = async (request: Request) => {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
    sent.push({ token, body: await request.json() });
    const answer = accepts(token) ? { accepted: [], rejected: [] } : { error: { code: 'x' } };
    return Response.json(answer, { status: accepts(token) ? 200 : 401 });
  };
  const api = createApi({
    baseUrl: 'https://api.example',
    accessToken: () => session.accessToken('user'),
    fetch: createAuthorizedFetch(session, 'user', server),
  });
  const push = () => api.POST('/api/v1/sync/push', { body: { changes: [] } });
  return { push, sent, answerWith, session };
}

describe('the authorized fetch', () => {
  it('sends an accepted request once', async () => {
    const { push, sent } = setUp(() => true);
    expect((await push()).response.status).toBe(200);
    expect(sent.map(({ token }) => token)).toEqual(['access-0']);
  });

  it('repeats a refused request, with its body, using a new token', async () => {
    const { push, sent } = setUp((token) => token === 'access-1');
    expect((await push()).response.status).toBe(200);
    expect(sent).toEqual([
      { token: 'access-0', body: { changes: [] } },
      { token: 'access-1', body: { changes: [] } },
    ]);
  });

  it('does not repeat a request of somebody else with the token of the next person', async () => {
    const { push, sent, session } = setUp(() => {
      session.start(signedIn('another', 'b'));
      return false;
    });
    expect((await push()).response.status).toBe(401);
    expect(sent.map(({ token }) => token)).toEqual(['access-0']);
  });

  it('gives up after the second refusal', async () => {
    const { push, sent } = setUp(() => false);
    expect((await push()).response.status).toBe(401);
    expect(sent).toHaveLength(2);
  });

  it('does not repeat when no new token can be had', async () => {
    const { push, sent, answerWith } = setUp(() => false);
    answerWith(() => Promise.resolve(err('Offline')));
    expect((await push()).response.status).toBe(401);
    expect(sent).toHaveLength(1);
  });
});
