import { err, ok, type Result } from '@/core/domain/Result';

import type { Page, PullError, SyncStore, Timers } from './ports';
import { EDIT_DELAY_MS, FIRST_RETRY_MS, LAST_RETRY_MS, Synchronizer } from './Synchronizer';

type Answer = Result<Page, PullError>;
const done: Answer = ok({ records: [], cursor: null, hasMore: false });

const emptyStore: SyncStore = {
  outgoing: () => [],
  settle: () => undefined,
  cursor: () => null,
  apply: () => undefined,
  moveCursor: () => undefined,
  requeueEverything: () => undefined,
  startOver: () => undefined,
  finishPull: () => undefined,
  stuck: () => 0,
};

const settle = () => new Promise((resolve) => setImmediate(resolve));

function setUp(random = 1) {
  const waiting: ((answer: Answer) => void)[] = [];
  let pulls = 0;
  let timer: { delay: number; work: () => void } | null = null;
  const crashes: unknown[] = [];
  const store = { ...emptyStore };
  const timers: Timers = {
    after(delay, work) {
      const own = { delay, work };
      timer = own;
      return () => {
        if (timer === own) timer = null;
      };
    },
    breathe: () => Promise.resolve(),
  };
  const synchronizer = new Synchronizer({
    store,
    gateway: {
      push: () => Promise.resolve(ok([])),
      pull: () => {
        pulls += 1;
        return new Promise((resolve) => waiting.push(resolve));
      },
    },
    timers,
    random: () => random,
    onCrash: (error) => crashes.push(error),
  });
  const answer = async (result: Answer = done) => {
    await settle();
    waiting.shift()?.(result);
    await settle();
  };
  const fire = () => {
    const due = timer;
    timer = null;
    due?.work();
  };
  return {
    synchronizer,
    store,
    answer,
    fire,
    crashes,
    pulls: () => pulls,
    delay: () => timer?.delay,
  };
}

describe('Synchronizer', () => {
  it('runs a cycle on request and reports it', async () => {
    const { synchronizer, answer } = setUp();
    const seen: unknown[] = [];
    synchronizer.subscribe(() => seen.push(synchronizer.current()));
    synchronizer.request();
    await answer();
    expect(seen).toEqual([
      { isRunning: true, last: null, stuck: 0 },
      { isRunning: false, last: 'Done', stuck: 0 },
    ]);
  });

  it('counts the changes the server will never take', async () => {
    const { synchronizer, answer, store } = setUp();
    store.stuck = () => 2;
    synchronizer.request();
    await answer();
    expect(synchronizer.current()).toMatchObject({ last: 'Done', stuck: 2 });
  });

  it.each(['request', 'edited'] as const)(
    'runs one at a time; any number of %s in between means one more',
    async (signal) => {
      const { synchronizer, answer, pulls } = setUp();
      synchronizer.request();
      synchronizer[signal]();
      synchronizer[signal]();
      await settle();
      expect(pulls()).toBe(1);
      await answer();
      expect(pulls()).toBe(2);
      await answer();
      expect(pulls()).toBe(2);
    },
  );

  it('waits for a burst of edits to end', async () => {
    const { synchronizer, fire, delay, pulls } = setUp();
    synchronizer.edited();
    synchronizer.edited();
    expect(delay()).toBe(EDIT_DELAY_MS);
    expect(pulls()).toBe(0);
    fire();
    await settle();
    expect(pulls()).toBe(1);
  });

  it.each(['Offline', 'ServerFailed', 'ServerRestored'] as const)(
    'tries again later and later after %s, but never later than the limit',
    async (error) => {
      const { synchronizer, answer, fire, delay } = setUp();
      synchronizer.request();
      const delays: (number | undefined)[] = [];
      for (let i = 0; i < 10; i += 1) {
        await answer(err(error));
        if (error === 'ServerRestored') await answer(err(error));
        delays.push(delay());
        fire();
      }
      expect(delays.slice(0, 3)).toEqual([FIRST_RETRY_MS, 2 * FIRST_RETRY_MS, 4 * FIRST_RETRY_MS]);
      expect(delays.at(-1)).toBe(LAST_RETRY_MS);
    },
  );

  it('keeps half of the wait, the rest is random', async () => {
    const { synchronizer, answer, delay } = setUp(0);
    synchronizer.request();
    await answer(err('Offline'));
    expect(delay()).toBe(FIRST_RETRY_MS / 2);
  });

  it('does not let edits change the wait, but a request does', async () => {
    const { synchronizer, answer, delay, pulls } = setUp(0.5);
    synchronizer.request();
    await answer(err('Offline'));
    const waits = delay();
    synchronizer.edited();
    expect(delay()).toBe(waits);
    synchronizer.request();
    await settle();
    expect(pulls()).toBe(2);
    expect(delay()).toBeUndefined();
  });

  it('starts the waits anew after a success', async () => {
    const { synchronizer, answer, fire, delay } = setUp();
    synchronizer.request();
    await answer(err('Offline'));
    fire();
    await answer();
    expect(delay()).toBeUndefined();
    synchronizer.request();
    await answer(err('Offline'));
    expect(delay()).toBe(FIRST_RETRY_MS);
  });

  it('waits for a new sign-in after the session ended', async () => {
    const { synchronizer, answer, delay, pulls } = setUp();
    synchronizer.request();
    await answer(err('SignedOut'));
    expect(delay()).toBeUndefined();
    synchronizer.request();
    await answer();
    expect(pulls()).toBe(2);
    expect(synchronizer.current().last).toBe('Done');
  });

  it('reports a crash and tries again later', async () => {
    const { synchronizer, store, answer, crashes, delay } = setUp();
    const failure = new Error('disk');
    store.moveCursor = () => {
      throw failure;
    };
    synchronizer.request();
    await answer();
    expect(crashes).toEqual([failure]);
    expect(synchronizer.current()).toEqual({ isRunning: false, last: 'Crashed', stuck: 0 });
    expect(delay()).toBe(FIRST_RETRY_MS);
  });

  it('does nothing more once stopped, also in the middle of a cycle', async () => {
    const { synchronizer, store, answer, delay, pulls } = setUp();
    store.moveCursor = jest.fn();
    synchronizer.request();
    await settle();
    synchronizer.stop();
    await answer();
    expect(store.moveCursor).not.toHaveBeenCalled();
    synchronizer.request();
    synchronizer.edited();
    await settle();
    expect(delay()).toBeUndefined();
    expect(pulls()).toBe(1);
  });

  it('forgets a planned cycle when stopped', () => {
    const { synchronizer, delay } = setUp();
    synchronizer.edited();
    synchronizer.stop();
    expect(delay()).toBeUndefined();
  });
});
