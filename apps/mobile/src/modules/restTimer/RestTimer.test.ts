import { RestTimer } from './RestTimer';

function setUp() {
  let now = 1_000_000;
  let scheduled: { at: number; work: () => void } | null = null;
  const onEnd = jest.fn();
  const timer = new RestTimer({
    now: () => now,
    after: (milliseconds, work) => {
      const own = { at: now + milliseconds, work };
      scheduled = own;
      return () => {
        if (scheduled === own) scheduled = null;
      };
    },
    onEnd,
  });
  const pass = (seconds: number) => {
    now += seconds * 1000;
    const due = scheduled;
    if (!due || due.at > now) return;
    scheduled = null;
    due.work();
  };
  return { timer, pass, onEnd, isScheduled: () => scheduled !== null };
}

describe('the rest', () => {
  it('is not there at first', () => expect(setUp().timer.view()).toBeNull());

  it('counts down and ends once', () => {
    const { timer, pass, onEnd } = setUp();
    timer.start(360);
    expect(timer.remaining()).toBe(360);
    pass(108);
    expect(timer.remaining()).toBe(252);
    expect(timer.msLeft()).toBe(252_000);
    expect(timer.view()).toMatchObject({ total: 360 });
    pass(252);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(timer.view()).toBeNull();
    expect(timer.remaining()).toBe(0);
  });

  it('shows a whole second until it is over', () => {
    const { timer, pass } = setUp();
    timer.start(10);
    pass(0.4);
    expect(timer.remaining()).toBe(10);
    pass(9.5);
    expect(timer.remaining()).toBe(1);
  });

  it('can be longer by half a minute', () => {
    const { timer, pass, onEnd } = setUp();
    timer.start(60);
    pass(30);
    timer.extend(30);
    expect(timer.remaining()).toBe(60);
    expect(timer.view()).toMatchObject({ total: 90 });
    pass(59);
    expect(onEnd).not.toHaveBeenCalled();
    pass(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('can be skipped, without a vibration', () => {
    const { timer, pass, onEnd, isScheduled } = setUp();
    timer.start(60);
    timer.skip();
    expect(timer.view()).toBeNull();
    expect(isScheduled()).toBe(false);
    pass(60);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('starts anew after the next set', () => {
    const { timer, pass, onEnd } = setUp();
    timer.start(60);
    pass(50);
    timer.start(60);
    pass(50);
    expect(onEnd).not.toHaveBeenCalled();
    pass(10);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('that ended while the app was asleep is over when it wakes up', () => {
    const { timer, onEnd, pass } = setUp();
    timer.start(60);
    pass(600);
    expect(timer.view()).toBeNull();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('of no length does not start', () => {
    const { timer } = setUp();
    timer.start(0);
    expect(timer.view()).toBeNull();
  });

  it('begins folded, also after one that was opened', () => {
    const { timer } = setUp();
    timer.start(60);
    expect(timer.view()?.isOpen).toBe(false);
    timer.setOpen(true);
    timer.setOpen(false);
    expect(timer.view()?.isOpen).toBe(false);
    timer.start(60);
    expect(timer.view()?.isOpen).toBe(false);
  });

  it('does nothing without a rest', () => {
    const { timer, isScheduled } = setUp();
    timer.extend(30);
    timer.setOpen(true);
    timer.skip();
    expect(timer.view()).toBeNull();
    expect(isScheduled()).toBe(false);
  });

  it('tells about changes until unsubscribed', () => {
    const { timer } = setUp();
    const heard = jest.fn();
    const stop = timer.subscribe(heard);
    timer.start(60);
    stop();
    timer.skip();
    expect(heard).toHaveBeenCalledTimes(1);
  });
});
