import { scrubEvent } from './scrubEvent';

const SECRETS = ['Ada', 'ada@example.com', '61400', 'user-1', '203.0.113.7', 'bolało kolano'];

const event = {
  event_id: 'e1',
  timestamp: 1,
  platform: 'javascript',
  level: 'error',
  release: '0.1.0',
  environment: 'production',
  message: 'Ada failed',
  user: { id: 'user-1', email: 'ada@example.com', ip_address: '203.0.113.7' },
  request: { url: 'https://api.example/me?email=ada@example.com' },
  server_name: 'iPhone (Ada)',
  breadcrumbs: [{ message: 'bolało kolano' }],
  tags: { weight: '61400' },
  extra: { weight: 61400 },
  contexts: { device: { name: 'iPhone (Ada)' } },
  added_by_a_future_sdk: 'Ada',
  exception: {
    values: [
      {
        type: 'DrizzleQueryError',
        value: 'Failed query: insert into sets params: 61400, bolało kolano',
        mechanism: { data: { note: 'bolało kolano' } },
        stacktrace: {
          frames: [
            {
              filename: 'app:///main.jsbundle?user=ada@example.com',
              function: 'saveSet',
              lineno: 3,
              colno: 4,
              in_app: true,
              vars: { weight: 61400 },
              context_line: 'const name = "Ada"',
            },
          ],
        },
      },
    ],
  },
};

describe('a crash report', () => {
  it.each(SECRETS)('does not contain %s', (secret) => {
    expect(JSON.stringify(scrubEvent(event))).not.toContain(secret);
  });

  it('still says what broke and where', () => {
    expect(scrubEvent(event)).toEqual({
      event_id: 'e1',
      timestamp: 1,
      platform: 'javascript',
      level: 'error',
      release: '0.1.0',
      environment: 'production',
      exception: {
        values: [
          {
            type: 'DrizzleQueryError',
            stacktrace: {
              frames: [
                {
                  filename: 'app:///main.jsbundle',
                  function: 'saveSet',
                  lineno: 3,
                  colno: 4,
                  in_app: true,
                },
              ],
            },
          },
        ],
      },
    });
  });

  it('does not trust a name of an error that is not a class name', () => {
    const named = { exception: { values: [{ type: 'ada@example.com' }] } };
    expect(scrubEvent(named).exception?.values?.[0]?.type).toBe('Error');
  });

  it('copes with an empty event', () => {
    expect(scrubEvent({})).toEqual({ exception: { values: [] } });
  });
});
