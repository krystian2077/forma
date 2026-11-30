import { AuthSession } from '@/features/account';
import { createFakeGateway, createFakeStore, signedIn } from '@/features/account/testing/fakes';
import { profile } from '@/platform/db/schema/account';
import { createTestDatabase } from '@/platform/db/testing/createTestDatabase';
import type { Database } from '@/platform/db/Database';

import { openAccountScope, type ScopeDependencies } from './AccountScope';
import { ActiveAccount } from './ActiveAccount';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: {} }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-crypto', () => ({}));
jest.mock('@react-native-community/netinfo', () => ({}));

const ADA = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21';
const BOB = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b22';

/** As if it had come from the server: making one would be an edit of its own. */
const haveProfile = (active: ActiveAccount) => {
  const local = active.current()?.local;
  local?.transaction(() => {
    const row = { id: 'p', created_at: 1, updated_at: 1, version: 1, display_name: 'Ada' };
    const units = { weight_unit: 'kg', distance_unit: 'km' } as const;
    local.db
      .insert(profile)
      .values({ ...row, ...units, locale: 'pl', onboarding_step: 'done' })
      .run();
    local.touch('profile');
  });
};

function setUp() {
  const { store } = createFakeStore();
  const { gateway } = createFakeGateway();
  const session = new AuthSession(store, gateway);
  const files = new Map<string, Database>();
  const events: string[] = [];
  const requests: (string | null)[] = [];
  const delays: number[] = [];
  const contentRequests: string[] = [];
  let now = 1_000;
  const opportunities: (() => void)[] = [];
  let refused = '';
  const deps: ScopeDependencies = {
    session,
    clock: { now: () => new Date(now) },
    ids: { next: () => `id-${Math.random()}` },
    baseUrl: 'https://api.example',
    open: (userId) => {
      events.push(`open ${userId === ADA ? 'ada' : 'bob'}`);
      const db = files.get(userId) ?? createTestDatabase();
      files.set(userId, db);
      return {
        db,
        close: () => events.push('close'),
        erase: () => {
          events.push('erase');
          files.delete(userId);
        },
      };
    },
    send: (request) => {
      if (request.url.includes('/content/')) contentRequests.push(request.url);
      if (request.url.includes('/content/'))
        return Promise.resolve(Response.json({ exercises: 0, programs: 0 }));
      const token = request.headers.get('Authorization');
      requests.push(token);
      if (token === refused) return Promise.resolve(new Response('{}', { status: 401 }));
      return Promise.resolve(Response.json({ changes: [], cursor: null, has_more: false }));
    },
    notifier: {
      isAllowed: () => Promise.resolve(false),
      ask: () => Promise.resolve(false),
      replace: () => Promise.resolve(),
    },
    timers: {
      after: (delay) => {
        delays.push(delay);
        return () => undefined;
      },
      breathe: () => Promise.resolve(),
    },
    watch: (onOpportunity) => {
      opportunities.push(onOpportunity);
      return () => events.push('unwatch');
    },
    bundle: () => ({ hash: 'none', items: () => [{ id: 'x', data: { version: 1 } }] }),
    onCrash: (error) => events.push(String(error)),
  };
  const createActive = () => new ActiveAccount(session, (userId) => openAccountScope(userId, deps));
  const refuse = (token: string) => {
    refused = token;
  };
  const setNow = (time: number) => {
    now = time;
  };
  return {
    contentRequests,
    setNow,
    refuse,
    delays,
    opportunities,
    session,
    events,
    requests,
    createActive,
    active: createActive(),
  };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
const accent = 'appearance.accent';

describe('the active account', () => {
  it('is nobody at first', () => {
    const { active, events } = setUp();
    expect(active.current()).toBeNull();
    expect(events).toEqual([]);
  });

  it('opens with the sign-in and is known before the first frame after a restart', () => {
    const { active, session, createActive } = setUp();
    const heard = jest.fn();
    active.subscribe(heard);
    session.start(signedIn(ADA));
    expect(heard).toHaveBeenCalledTimes(1);
    active.current()?.settings.set(accent, 'pink');
    expect(createActive().current()?.settings.get(accent)).toBe('pink');
  });

  it('talks to the server only once started', async () => {
    const { active, session, requests } = setUp();
    session.start(signedIn(ADA));
    await settle();
    expect(requests).toEqual([]);
    active.start();
    await settle();
    expect(requests).toEqual(['Bearer access-0']);
  });

  it('keeps the data of two people apart and loses none of them', async () => {
    const { active, session, events } = setUp();
    session.start(signedIn(ADA));
    active.start();
    active.current()?.settings.set(accent, 'pink');
    await session.end();
    expect(active.current()).toBeNull();
    session.start(signedIn(BOB));
    expect(active.current()?.settings.get(accent)).toBe('blue');
    await session.end();
    session.start(signedIn(ADA));
    expect(active.current()?.settings.get(accent)).toBe('pink');
    expect(events).toEqual([
      'open ada',
      'unwatch',
      'close',
      'open bob',
      'unwatch',
      'close',
      'open ada',
    ]);
  });

  it('stays open when the server ends the session, and resumes after a new sign-in', async () => {
    const { active, session, requests } = setUp();
    session.start(signedIn(ADA));
    active.start();
    await settle();
    const scope = active.current();
    session.start({ ...signedIn(ADA), tokens: null as never });
    expect(active.current()).toBe(scope);
    session.start(signedIn(ADA, 'new'));
    await settle();
    expect(active.current()).toBe(scope);
    expect(requests).toEqual(['Bearer access-0', 'Bearer access-new']);
  });

  it('does not synchronize again just because a token was renewed', async () => {
    const { active, session, requests } = setUp();
    session.start(signedIn(ADA));
    active.start();
    await settle();
    await session.renew(ADA, 'access-0');
    await settle();
    expect(requests).toHaveLength(1);
  });

  it('touches nothing after signing out in the middle of a cycle', async () => {
    const { active, session, events } = setUp();
    session.start(signedIn(ADA));
    active.start();
    await session.end();
    await settle();
    expect(events).toEqual(['open ada', 'unwatch', 'close']);
  });

  it('synchronizes when the phone sees an opportunity and soon after an edit', async () => {
    const { active, session, requests, opportunities, delays } = setUp();
    session.start(signedIn(ADA));
    haveProfile(active);
    active.start();
    active.start();
    expect(opportunities).toHaveLength(1);
    await settle();
    opportunities[0]?.();
    await settle();
    expect(requests).toHaveLength(2);
    active.current()?.settings.set(accent, 'pink');
    expect(delays).toHaveLength(1);
  });

  it('makes the profile after the first pull, not before', async () => {
    const { active, session } = setUp();
    session.start(signedIn(ADA));
    expect(active.current()?.person.view()).toBeNull();
    active.start();
    expect(active.current()?.person.view()).toBeNull();
    await settle();
    expect(active.current()?.person.view()).toMatchObject({ name: 'Ada', since: 1_000 });
  });

  it('renews a refused token by itself', async () => {
    const { active, session, requests, refuse } = setUp();
    refuse('Bearer access-0');
    session.start(signedIn(ADA));
    active.start();
    await settle();
    expect(requests).toEqual(['Bearer access-0', 'Bearer access-1']);
  });

  it('is deaf and silent once closed', async () => {
    const { active, session, requests, opportunities } = setUp();
    session.start(signedIn(ADA));
    active.start();
    await settle();
    const closed = active.current();
    const heard = jest.fn();
    closed?.settings.subscribe(heard);
    await session.end();
    opportunities[0]?.();
    await settle();
    expect(requests).toHaveLength(1);
    closed?.local.save('settings', 'x', { created_at: 1, key: 'k', value: 1 });
    expect(heard).not.toHaveBeenCalled();
  });

  it('looks for new content at the start and when the app comes back much later', async () => {
    const { active, session, contentRequests, opportunities, setNow } = setUp();
    session.start(signedIn(ADA));
    active.start();
    await settle();
    expect(contentRequests).toHaveLength(1);
    setNow(24 * 3_600_000);
    opportunities[0]?.();
    await settle();
    expect(contentRequests).toHaveLength(2);
  });

  it('stops working on content when the account is closed', async () => {
    const { active, session, contentRequests } = setUp();
    session.start(signedIn(ADA));
    active.start();
    // Before the first slice of the copy was unpacked.
    void session.end();
    await settle();
    expect(contentRequests).toEqual([]);
  });

  it('erases only this phone, then is nobody', async () => {
    const { active, session, events } = setUp();
    session.start(signedIn(ADA));
    active.current()?.settings.set(accent, 'pink');
    await active.eraseAndSignOut();
    expect(active.current()).toBeNull();
    session.start(signedIn(ADA));
    expect(active.current()?.settings.get(accent)).toBe('blue');
    expect(events).toEqual(['open ada', 'erase', 'open ada']);
  });
});
