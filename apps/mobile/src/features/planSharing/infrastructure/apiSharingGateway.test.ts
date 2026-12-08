import { createApi } from '@forma/api';

import { err, ok } from '@/core/domain/Result';

import type { PlanSnapshot } from '../domain/snapshot';
import { createApiSharingGateway } from './apiSharingGateway';

const TOKEN = 'abcdefghijklmnopqrstuv';
const EXPIRES = '2027-03-07T00:00:00Z';

const SNAPSHOT: PlanSnapshot = {
  name: 'Mój plan',
  days: [
    {
      name: 'Góra',
      weekdays: [1, 4],
      items: [
        {
          baseKey: 'lat_pulldown',
          name: 'Ściąganie',
          setType: 'weight_reps',
          sets: 3,
          reps: [8, 12],
          durationS: null,
          distanceM: null,
          restS: 90,
          isUnilateral: false,
          superset: null,
          warmups: 1,
        },
      ],
    },
  ],
};

const WIRE = {
  name: 'Mój plan',
  days: [
    {
      name: 'Góra',
      weekdays: [1, 4],
      items: [
        {
          base_key: 'lat_pulldown',
          name: 'Ściąganie',
          set_type: 'weight_reps',
          sets: 3,
          reps_min: 8,
          reps_max: 12,
          duration_s: null,
          distance_m: null,
          rest_s: 90,
          unilateral: false,
          superset_group: null,
          warmup_sets: 1,
        },
      ],
    },
  ],
};

function gatewayAnswering(answer: (request: Request) => Promise<Response>) {
  const asked: Request[] = [];
  const api = createApi({
    baseUrl: 'https://api.example',
    accessToken: () => undefined,
    fetch: (request) => {
      asked.push(request);
      return answer(request);
    },
  });
  return { gateway: createApiSharingGateway(api), asked };
}

const answering = (status: number, body: unknown = { error: { code: 'x', message: 'x' } }) =>
  gatewayAnswering(() => Promise.resolve(Response.json(body, { status })));

describe('the sharing gateway', () => {
  it('sends the snapshot in the words of the server', async () => {
    const answer = { token: TOKEN, url: `https://api.example/p/${TOKEN}`, expires_at: EXPIRES };
    const { gateway, asked } = answering(201, answer);
    expect(await gateway.share(SNAPSHOT)).toEqual(
      ok({ token: TOKEN, url: answer.url, expiresAt: Date.parse(EXPIRES) }),
    );
    expect(await asked[0]?.json()).toEqual({ plan_snapshot: WIRE });
  });

  it('reads a shared plan back as it was sent', async () => {
    const { gateway, asked } = answering(200, { plan_snapshot: WIRE, expires_at: EXPIRES });
    expect(await gateway.open(TOKEN)).toEqual(
      ok({ snapshot: SNAPSHOT, expiresAt: Date.parse(EXPIRES) }),
    );
    expect(asked[0]?.url).toBe(`https://api.example/api/v1/plans/share/${TOKEN}`);
  });

  it('fills in what the server leaves out and drops a weekday that is not one', async () => {
    const item = { name: 'Moje', set_type: 'time', sets: 1, unilateral: true };
    const wire = { name: 'P', days: [{ name: 'D', weekdays: [0, 3, 9], items: [item] }] };
    const { gateway } = answering(200, { plan_snapshot: wire, expires_at: EXPIRES });
    const opened = await gateway.open(TOKEN);
    expect(opened.ok && opened.value.snapshot.days[0]).toEqual({
      name: 'D',
      weekdays: [3],
      items: [
        {
          baseKey: null,
          name: 'Moje',
          setType: 'time',
          sets: 1,
          reps: null,
          durationS: null,
          distanceM: null,
          restS: null,
          isUnilateral: true,
          superset: null,
          warmups: 0,
        },
      ],
    });
  });

  it.each([
    [409, 'TooMany'],
    [401, 'Unavailable'],
    [500, 'Unavailable'],
  ] as const)('a share answered %s is %s', async (status, error) => {
    expect(await answering(status).gateway.share(SNAPSHOT)).toEqual(err(error));
  });

  it.each([
    [404, 'Gone'],
    [429, 'Unavailable'],
    [500, 'Unavailable'],
  ] as const)('an open answered %s is %s', async (status, error) => {
    expect(await answering(status).gateway.open(TOKEN)).toEqual(err(error));
  });

  it('is offline when nothing reaches the server', async () => {
    const { gateway } = gatewayAnswering(() => Promise.reject(new TypeError('Network failed')));
    expect(await gateway.share(SNAPSHOT)).toEqual(err('Offline'));
    expect(await gateway.open(TOKEN)).toEqual(err('Offline'));
  });
});
