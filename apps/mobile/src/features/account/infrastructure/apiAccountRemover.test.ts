import { createApi } from '@forma/api';

import { createApiAccountRemover } from './apiAccountRemover';

const remover = (answer: () => Promise<Response>) => {
  const asked: Request[] = [];
  const api = createApi({
    baseUrl: 'https://forma.test',
    accessToken: () => 'token',
    fetch: (request) => {
      asked.push(request);
      return answer();
    },
  });
  return { remove: () => createApiAccountRemover(api).remove(), asked };
};

it('asks the server to delete the account', async () => {
  const { remove, asked } = remover(() => Promise.resolve(new Response(null, { status: 204 })));
  expect(await remove()).toEqual({ ok: true, value: null });
  expect(asked[0]?.method).toBe('DELETE');
  expect(asked[0]?.url).toBe('https://forma.test/api/v1/account');
});

it.each([
  [401, 'Refused'],
  [429, 'ServerFailed'],
  [503, 'ServerFailed'],
])('%i is %s', async (status, error) => {
  const { remove } = remover(() => Promise.resolve(new Response('{}', { status })));
  expect(await remove()).toEqual({ ok: false, error });
});

it('without a connection nothing happened', async () => {
  const { remove } = remover(() => Promise.reject(new TypeError('offline')));
  expect(await remove()).toEqual({ ok: false, error: 'Offline' });
});
