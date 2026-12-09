import { intentAction, type IntentContext } from './intentAction';

const idle: IntentContext = {
  isRunning: false,
  today: { dayId: 'day-1', canStart: true },
  isVoiceOn: true,
  isSupplementsOn: true,
};

describe('a shortcut of the iPhone', () => {
  it('opens the workout that runs, and never starts a second one', () => {
    expect(intentAction('startWorkout', { ...idle, isRunning: true })).toEqual({
      kind: 'session',
      listen: false,
    });
  });

  it('starts the training of today', () => {
    expect(intentAction('startWorkout', idle)).toEqual({
      kind: 'start',
      dayId: 'day-1',
      listen: false,
    });
  });

  it('goes to Trening when today has nothing to start', () => {
    expect(intentAction('startWorkout', { ...idle, today: null })).toEqual({ kind: 'home' });
    expect(
      intentAction('startWorkout', { ...idle, today: { dayId: 'day-1', canStart: false } }),
    ).toEqual({ kind: 'home' });
  });

  it('listens for a set when the voice is turned on', () => {
    expect(intentAction('saveSetByVoice', { ...idle, isRunning: true })).toEqual({
      kind: 'session',
      listen: true,
    });
    expect(intentAction('saveSetByVoice', idle)).toEqual({
      kind: 'start',
      dayId: 'day-1',
      listen: true,
    });
  });

  it('only opens the workout when the voice is off', () => {
    expect(intentAction('saveSetByVoice', { ...idle, isRunning: true, isVoiceOn: false })).toEqual({
      kind: 'session',
      listen: false,
    });
  });

  it('opens Suplementy only with the module', () => {
    expect(intentAction('openSupplements', idle)).toEqual({ kind: 'supplements' });
    expect(intentAction('openSupplements', { ...idle, isSupplementsOn: false })).toEqual({
      kind: 'home',
    });
  });

  it('ignores a shortcut of another version', () => {
    expect(intentAction('orderPizza', idle)).toEqual({ kind: 'unknown' });
  });
});
