import { createApi } from '@forma/api';

import { err, ok } from '@/core/domain/Result';

import { data } from '../testing/contentData';
import { createApiContentGateway } from './apiContentGateway';

describe('the gateway', () => {
  const gatewayAnswering = (answer: (url: string) => Promise<Response>) =>
    createApiContentGateway(
      createApi({
        baseUrl: 'https://api.example',
        accessToken: () => 't',
        fetch: (request) => answer(request.url),
      }),
    );
  const json = (body: unknown, status = 200) => Promise.resolve(Response.json(body, { status }));

  it('translates versions and changes', async () => {
    const urls: string[] = [];
    const gateway = gatewayAnswering((url) => {
      urls.push(url);
      return url.endsWith('meta')
        ? json({ exercises: 3, programs: 1 })
        : json({ version: 3, items: [{ id: 'a', is_retired: true, data: data('a') }] });
    });
    expect(await gateway.versions()).toEqual(ok({ exercises: 3, programs: 1 }));
    expect(await gateway.changesSince('exercises', 2)).toEqual(
      ok({ version: 3, items: [{ id: 'a', isRetired: true, data: data('a') }] }),
    );
    expect(urls[1]).toBe('https://api.example/api/v1/content/exercises?since_version=2');
    await gateway.changesSince('programs', 0);
    expect(urls[2]).toContain('/content/programs');
  });

  it.each([
    ['a refusal', () => json({ error: { code: 'x', message: '' } }, 401)],
    ['no connection', () => Promise.reject(new TypeError('Network failed'))],
    ['a captive portal', () => json({ hello: 'wifi' })],
  ])('takes %s for an unavailable server', async (_, answer) => {
    const gateway = gatewayAnswering(answer);
    expect(await gateway.versions()).toEqual(err('Unavailable'));
    expect(await gateway.changesSince('exercises', 0)).toEqual(err('Unavailable'));
  });
});
