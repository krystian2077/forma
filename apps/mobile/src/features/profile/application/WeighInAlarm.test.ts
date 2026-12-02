import { WeighInAlarm, type Alarms } from './WeighInAlarm';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function setUp(at = '07:30', now = new Date(2026, 11, 2, 6, 0)) {
  const rung = new Map<string, Date>();
  const alarms: Alarms = {
    ringOnce: async ({ name, at: moment }) => void rung.set(name, moment),
    silence: async (name) => void rung.delete(name),
  };
  const measurements: { date: string; grams: number }[] = [];
  let listener = () => undefined as void;
  let time = at;
  const alarm = new WeighInAlarm({
    weights: {
      all: () => measurements,
      subscribe: (next) => {
        listener = next;
        return () => undefined;
      },
    },
    at: () => time,
    alarms,
    now: () => now,
    title: () => 'Waga dziś',
    onCrash: (error) => {
      throw error;
    },
  });
  const weigh = (date: string) => {
    measurements.push({ date, grams: 70_000 });
    listener();
  };
  const setTime = (next: string) => {
    time = next;
    alarm.refresh();
  };
  return { alarm, rung, weigh, setTime };
}

it('rings every morning of the coming week at the time asked for', async () => {
  const { alarm, rung } = setUp();
  alarm.start();
  await settle();
  expect([...rung.keys()]).toHaveLength(7);
  expect(rung.get('weight:2026-12-02')).toEqual(new Date(2026, 11, 2, 7, 30));
  expect(rung.get('weight:2026-12-08')).toEqual(new Date(2026, 11, 8, 7, 30));
});

it('is quiet on a day already weighed, and not at a time that has passed', async () => {
  const { alarm, rung, weigh } = setUp();
  alarm.start();
  weigh('2026-12-02');
  await settle();
  expect(rung.has('weight:2026-12-02')).toBe(false);
  expect(rung.has('weight:2026-12-03')).toBe(true);
  const late = setUp('05:00');
  late.alarm.start();
  await settle();
  expect(late.rung.has('weight:2026-12-02')).toBe(false);
  expect(late.rung.size).toBe(6);
});

it('turned off or signed out, rings no more', async () => {
  const { alarm, rung, setTime } = setUp();
  alarm.start();
  setTime('');
  await settle();
  expect(rung.size).toBe(0);
  setTime('08:00');
  await settle();
  expect(rung.size).toBe(7);
  alarm.close();
  await settle();
  expect(rung.size).toBe(0);
});
