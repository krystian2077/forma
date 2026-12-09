import { AuthSession } from '@/features/account';
import { createFakeGateway, createFakeStore } from '@/features/account/testing/fakes';
import { createTestDatabase } from '@/platform/db/testing/createTestDatabase';
import type { Database } from '@/platform/db/Database';
import { createFakePhotoFiles, createFakePicker } from '@/features/profile/testing/fakePhotos';

import { openAccountScope, type ScopeDependencies } from '../AccountScope';
import { ActiveAccount } from '../ActiveAccount';

export const ADA = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21';
export const BOB = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b22';

/** Accounts on one phone, with everything outside of it replaced. */
export function setUpScopes(extra: Partial<Pick<ScopeDependencies, 'health'>> = {}) {
  const { store } = createFakeStore();
  const { gateway } = createFakeGateway();
  const session = new AuthSession(store, gateway);
  const files = new Map<string, Database>();
  const events: string[] = [];
  const requests: (string | null)[] = [];
  const delays: number[] = [];
  const rung: string[] = [];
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
      isAllowed: () => Promise.resolve(true),
      ask: () => Promise.resolve(false),
      ringOnce: () => Promise.resolve(),
      silence: () => Promise.resolve(),
      clear: () => {
        rung.push('');
        return Promise.resolve();
      },
      replace: (triggers) => {
        rung.push(triggers.map(({ title }) => title).join());
        return Promise.resolve();
      },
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
    photos: { files: () => createFakePhotoFiles(), picker: createFakePicker() },
    bundle: () => ({ hash: 'none', items: () => [{ id: 'x', data: { version: 1 } }] }),
    onCrash: (error) => events.push(String(error)),
    ...extra,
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
    rung,
    opportunities,
    session,
    events,
    requests,
    createActive,
    active: createActive(),
  };
}
