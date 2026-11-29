import { err, ok, type Result } from '@/core/domain/Result';

import { createFakeGateway, createFakeStore, signedIn } from '../testing/fakes';
import { AuthSession } from './AuthSession';
import type { GatewayError, Tokens } from './ports';

function setUp() {
  const fakeStore = createFakeStore();
  const fakeGateway = createFakeGateway();
  const session = new AuthSession(fakeStore.store, fakeGateway.gateway);
  session.start(signedIn());
  return { session, ...fakeStore, ...fakeGateway };
}

describe('AuthSession', () => {
  it('survives a restart', () => {
    const { store, gateway } = setUp();
    const restarted = new AuthSession(store, gateway);
    expect(restarted.current()).toEqual({
      userId: 'user',
      displayName: 'Ada',
      tokens: signedIn().tokens,
    });
    expect(restarted.accessToken('user')).toBe('access-0');
  });

  it('renews the refused token and stores the new pair', async () => {
    const { session, saved, refreshes } = setUp();
    expect(await session.renew('user', 'access-0')).toBe('access-1');
    expect(refreshes).toEqual(['refresh-0']);
    expect(saved()?.tokens).toEqual({ access: 'access-1', refresh: 'refresh-1' });
  });

  it('refreshes once for two requests refused at the same time', async () => {
    const { session, refreshes } = setUp();
    const renewed = await Promise.all([
      session.renew('user', 'access-0'),
      session.renew('user', 'access-0'),
    ]);
    expect(renewed).toEqual(['access-1', 'access-1']);
    expect(refreshes).toHaveLength(1);
  });

  it('gives the current token to a request refused with an older one', async () => {
    const { session, refreshes } = setUp();
    await session.renew('user', 'access-0');
    expect(await session.renew('user', 'access-0')).toBe('access-1');
    expect(refreshes).toHaveLength(1);
  });

  it('can refresh again later', async () => {
    const { session } = setUp();
    await session.renew('user', 'access-0');
    expect(await session.renew('user', 'access-1')).toBe('access-2');
  });

  it.each(['Offline', 'ServerFailed'] as const)('keeps the tokens after %s', async (error) => {
    const { session, saved, answerWith } = setUp();
    answerWith(() => Promise.resolve(err(error)));
    expect(await session.renew('user', 'access-0')).toBeNull();
    expect(saved()?.tokens).toEqual(signedIn().tokens);
  });

  it('repeats the same refresh token after a lost answer', async () => {
    const { session, refreshes, answerWith } = setUp();
    answerWith(() => Promise.resolve(err('Offline')));
    await session.renew('user', 'access-0');
    await session.renew('user', 'access-0');
    expect(refreshes).toEqual(['refresh-0', 'refresh-0']);
  });

  it('lets the person stay when the server ends the session', async () => {
    const { session, saved, refreshes, answerWith } = setUp();
    answerWith(() => Promise.resolve(err('Refused')));
    expect(await session.renew('user', 'access-0')).toBeNull();
    expect(saved()).toEqual({ userId: 'user', displayName: 'Ada', tokens: null });
    expect(session.accessToken('user')).toBeUndefined();
    expect(await session.renew('user', undefined)).toBeNull();
    expect(refreshes).toHaveLength(1);
  });

  it('signs out at once, then tells the server', async () => {
    const { session, saved, signedOut } = setUp();
    const ending = session.end();
    expect(saved()).toBeNull();
    await ending;
    expect(session.current()).toBeNull();
    expect(signedOut).toEqual(['access-0']);
  });

  it.each([
    ['the new tokens', ok({ access: 'late', refresh: 'late' })],
    ['the refusal', err('Refused' as const)],
  ])('drops %s of somebody who signed out meanwhile', async (_, late) => {
    const { session, answerWith, saved } = setUp();
    let release: (result: Result<Tokens, GatewayError>) => void = () => undefined;
    answerWith(() => new Promise((resolve) => (release = resolve)));
    const renewing = session.renew('user', 'access-0');
    await session.end();
    session.start(signedIn('another'));
    release(late);
    expect(await renewing).toBeNull();
    expect(saved()).toMatchObject({ userId: 'another', tokens: signedIn().tokens });
  });

  it('never gives the token of one person to a request of another', async () => {
    const { session, refreshes } = setUp();
    expect(session.accessToken('another')).toBeUndefined();
    expect(await session.renew('another', 'old')).toBeNull();
    expect(refreshes).toEqual([]);
  });

  it('tells about every change until unsubscribed', async () => {
    const { session } = setUp();
    const heard = jest.fn();
    const stop = session.subscribe(heard);
    await session.renew('user', 'access-0');
    stop();
    await session.end();
    expect(heard).toHaveBeenCalledTimes(1);
  });
});
