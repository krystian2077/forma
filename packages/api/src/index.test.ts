import { createApi, type Payload } from './index';

function setUp(status: number, body: unknown) {
  const sent: Request[] = [];
  let token: string | undefined = 'first';
  const api = createApi({
    baseUrl: 'https://api.example',
    accessToken: () => token,
    fetch: (request) => {
      sent.push(request);
      return Promise.resolve(Response.json(body, { status }));
    },
  });
  return { api, sent, setToken: (next: string | undefined) => (token = next) };
}

const plan: Payload<'plans'> = {
  created_at: 1,
  name: 'Plan',
  source: 'own',
  status: 'active',
};

describe('createApi', () => {
  it('sends changes with the current token', async () => {
    const { api, sent, setToken } = setUp(200, { accepted: [], rejected: [] });
    setToken('second');

    await api.POST('/api/v1/sync/push', {
      body: {
        changes: [{ table: 'plans', id: 'a', op: 'upsert', updated_at: 1, payload: plan }],
      },
    });

    expect(sent[0]?.url).toBe('https://api.example/api/v1/sync/push');
    expect(sent[0]?.headers.get('Authorization')).toBe('Bearer second');
    expect(await sent[0]?.json()).toMatchObject({ changes: [{ payload: { name: 'Plan' } }] });
  });

  it('sends no header before signing in', async () => {
    const { api, sent, setToken } = setUp(200, { status: 'ok' });
    setToken(undefined);

    await api.GET('/api/v1/health');

    expect(sent[0]?.headers.has('Authorization')).toBe(false);
  });

  it('narrows a pulled record by its table', async () => {
    const record = { table: 'plans', id: 'a', server_seq: 1, version: 1, updated_at: 1 };
    const { api } = setUp(200, {
      changes: [{ ...record, deleted_at: null, payload: plan }],
      cursor: 'opaque',
      has_more: false,
    });

    const { data } = await api.GET('/api/v1/sync/pull', {
      params: { query: { cursor: 'before' } },
    });

    const change = data?.changes[0];
    expect(change?.table === 'plans' ? change.payload?.name : undefined).toBe('Plan');
  });

  it('returns an error as a value', async () => {
    const body = { error: { code: 'cursor_expired', message: 'Pull everything again.' } };
    const { api } = setUp(410, body);

    const { data, error } = await api.GET('/api/v1/sync/pull');

    expect(data).toBeUndefined();
    expect(error?.error.code).toBe('cursor_expired');
  });
});
