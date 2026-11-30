import { createPhone, reached, running, until } from './phone';
import { uuid } from './samples';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: {} }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-crypto', () => ({}));
jest.mock('@react-native-community/netinfo', () => ({}));

const person = `account-${uuid()}`;

describe('an account', () => {
  afterEach(() => running.forEach((kill) => kill()));

  it('is described on one phone, known on the other one, and then deleted', async () => {
    const phone = await createPhone(person);
    const app = phone.launch();
    const second = (await createPhone(person)).launch();
    app.start();
    second.start();
    expect(app.arrival.current()).toBe('loading');
    await until(() => app.person.view() !== null && second.person.view() !== null);
    expect(app.arrival.current()).toBe('onboarding');
    expect(second.arrival.current()).toBe('onboarding');

    expect(app.person.change({ name: 'Ewa', heightMm: 1680, goal: 'strength' })).toBe(true);
    app.person.change({ onboardingStep: 'done' });
    expect(app.arrival.current()).toBe('app');
    app.bodyWeight.save('2026-11-30', 61_400);
    await reached(app, second, () => second.person.view()?.name === 'Ewa');
    expect(second.person.view()).toMatchObject({ heightMm: 1680, goal: 'strength' });
    // Answered on one phone, so the other one does not ask.
    expect(second.arrival.current()).toBe('app');
    await until(() => second.bodyWeight.all()[0]?.grams === 61_400);

    phone.setOnline(false);
    expect(await app.remover.remove()).toEqual({ ok: false, error: 'Offline' });
    phone.setOnline(true);
    expect(await app.remover.remove()).toEqual({ ok: true, value: null });

    // The other phone finds out, keeps what it has and sends nothing more.
    second.sync.request();
    await until(() => second.sync.current().last === 'SignedOut');
    expect(second.person.view()?.name).toBe('Ewa');
    expect(await second.remover.remove()).toEqual({ ok: false, error: 'Refused' });

    // The same Apple account may come back, to an empty place.
    const again = await createPhone(person);
    expect(again.userId).not.toBe(phone.userId);
    const fresh = again.launch();
    fresh.start();
    await until(() => fresh.sync.current().last === 'Done' && fresh.person.view() !== null);
    expect(fresh.bodyWeight.all()).toEqual([]);
    expect(fresh.person.view()?.heightMm).toBeNull();
  });
});
