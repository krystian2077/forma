import { validate, version } from 'uuid';

import { naturalId, uuidGenerator } from './ids';

jest.mock('expo-crypto', () => ({
  getRandomBytes: (count: number) => crypto.getRandomValues(new Uint8Array(count)),
}));

describe('ids', () => {
  it('are unique UUIDs of version 7', () => {
    const ids = Array.from({ length: 500 }, () => uuidGenerator.next());
    expect(new Set(ids).size).toBe(500);
    expect(ids.every((id) => validate(id) && version(id) === 7)).toBe(true);
  });

  it('carry the time in front', () => {
    jest.useFakeTimers({ now: 1000 });
    const early = uuidGenerator.next();
    jest.setSystemTime(2000);
    const late = uuidGenerator.next();
    jest.useRealTimers();
    expect(early < late).toBe(true);
  });

  // Computed with Python: uuid.uuid5(namespace, 'settings:appearance.accent').
  it('of natural keys are the ones the server expects', () => {
    const user = '8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21';
    expect(naturalId(user, 'settings', 'appearance.accent')).toBe(
      '40cf8dee-3bc2-5bc6-8a03-2a887b7c5aac',
    );
  });
});
