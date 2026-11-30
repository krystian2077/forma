import { Arrival } from './Arrival';

function setUp(start: { isEmpty?: boolean; step?: string | null; isPulling?: boolean } = {}) {
  const now = { isEmpty: true, step: null as string | null, isPulling: true, ...start };
  const listeners = new Set<() => void>();
  const arrival = new Arrival({
    isEmpty: () => now.isEmpty,
    onboardingStep: () => now.step,
    isPulling: () => now.isPulling,
    sources: [
      {
        subscribe(listener) {
          listeners.add(listener);
          return () => void listeners.delete(listener);
        },
      },
    ],
  });
  const change = (next: Partial<typeof now>) => {
    Object.assign(now, next);
    [...listeners].forEach((listener) => listener());
  };
  return { arrival, change, listeners };
}

it.each([
  [{ isEmpty: false }, 'app'],
  [{ isEmpty: false, step: 'name' }, 'app'],
  [{ step: 'done' }, 'app'],
  [{ step: 'name' }, 'onboarding'],
  [{ isPulling: true }, 'loading'],
  [{ isPulling: false }, 'app'],
])('%j begins in %s', (start, stage) => {
  expect(setUp(start).arrival.current()).toBe(stage);
});

it('waits for the first pull, asks, and lets in', () => {
  const { arrival, change } = setUp();
  const heard = jest.fn();
  arrival.subscribe(heard);
  change({ isPulling: true });
  expect(heard).not.toHaveBeenCalled();
  change({ step: 'name', isPulling: false });
  expect(arrival.current()).toBe('onboarding');
  change({ step: 'done' });
  expect(arrival.current()).toBe('app');
  expect(heard).toHaveBeenCalledTimes(2);
});

it('a plan that arrives from the server ends the questions', () => {
  const { arrival, change } = setUp({ step: 'name' });
  change({ isEmpty: false });
  expect(arrival.current()).toBe('app');
});

it('once inside there is no way back', () => {
  const { arrival, change, listeners } = setUp({ step: 'name' });
  change({ step: 'done' });
  expect(listeners.size).toBe(0);
  change({ step: 'name' });
  expect(arrival.current()).toBe('app');
});

it('stops watching when the account is closed', () => {
  const { arrival, listeners } = setUp();
  arrival.close();
  expect(listeners.size).toBe(0);
});
