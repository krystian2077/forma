import { signedIn } from '@/features/account/testing/fakes';

import { ADA, setUpScopes as setUp } from './testing/setUpScopes';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: {} }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-apple-authentication', () => ({}));
jest.mock('expo-crypto', () => ({}));
jest.mock('@react-native-community/netinfo', () => ({}));

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

it('supplements ring only as long as their module is on', async () => {
  const { active, session, rung } = setUp();
  session.start(signedIn(ADA));
  active.start();
  const scope = active.current();
  scope?.supplements.save(null, {
    name: 'Magnez',
    abbr: 'Mg',
    color: 'purple',
    dose: 200_000,
    unit: 'mg',
    when: 'evening',
    time: '21:00',
    days: 'weekdays',
    weekdays: [1],
    hasReminder: true,
    left: null,
    note: '',
  });
  await settle();
  expect(rung.at(-1)).toBe('');
  scope?.settings.setFlag('modules.supplements', true);
  await settle();
  expect(rung.at(-1)).toBe('Magnez');
  scope?.settings.setFlag('modules.supplements', false);
  await settle();
  expect(rung.at(-1)).toBe('');
});
