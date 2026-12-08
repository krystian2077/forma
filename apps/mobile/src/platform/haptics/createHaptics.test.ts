import { createHaptics } from './createHaptics';
import type { HapticEngine } from './HapticEngine';

const createRecordingEngine = () => {
  const played: string[] = [];
  const record = (name: string) => () => {
    played.push(name);
    return Promise.resolve();
  };
  const engine: HapticEngine = {
    light: record('light'),
    medium: record('medium'),
    heavy: record('heavy'),
    selection: record('selection'),
    success: record('success'),
    warning: record('warning'),
  };
  return { engine, played };
};

describe('haptics', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    ['press', ['light']],
    ['selection', ['selection']],
    ['setSaved', ['medium']],
    ['record', ['heavy', 'medium']],
    ['restEnd', ['success', 'success', 'success']],
    ['success', ['success']],
    ['timerEnd', ['success', 'success', 'success']],
    ['error', ['warning']],
  ] as const)('%s plays its pattern', async (name, expected) => {
    const { engine, played } = createRecordingEngine();
    createHaptics(engine)[name]();
    await jest.runAllTimersAsync();
    expect(played).toEqual(expected);
  });

  it('spaces the three rest-end pulses by 150 ms', async () => {
    const { engine, played } = createRecordingEngine();
    createHaptics(engine).restEnd();
    await jest.advanceTimersByTimeAsync(149);
    expect(played).toHaveLength(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(played).toHaveLength(2);
  });

  it('keeps the workout-end pulse off by default', async () => {
    const { engine, played } = createRecordingEngine();
    createHaptics(engine).workoutEnd();
    await jest.runAllTimersAsync();
    expect(played).toEqual([]);
  });

  it('reads the preference on every call', async () => {
    const { engine, played } = createRecordingEngine();
    let enabled = false;
    const haptics = createHaptics(engine, () => enabled);
    haptics.setSaved();
    enabled = true;
    haptics.setSaved();
    await jest.runAllTimersAsync();
    expect(played).toEqual(['medium']);
  });

  it('never breaks the interaction when the device cannot vibrate', async () => {
    const { engine } = createRecordingEngine();
    const broken: HapticEngine = { ...engine, light: () => Promise.reject(new Error('no motor')) };
    expect(() => createHaptics(broken).press()).not.toThrow();
    await jest.runAllTimersAsync();
  });
});
