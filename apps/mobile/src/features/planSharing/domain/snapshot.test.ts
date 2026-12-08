import { appLinkOf, isShareToken } from './shareLink';
import {
  copyOf,
  MOST_DAYS,
  MOST_ITEMS,
  timesAWeek,
  toSnapshot,
  trainingsOf,
  type SharablePlan,
  type SharedItem,
} from './snapshot';

type PlanItem = SharablePlan['days'][number]['items'][number];

const item = (exerciseId: string, change: Partial<PlanItem> = {}): PlanItem => ({
  exerciseId,
  setType: 'weight_reps',
  sets: 3,
  reps: [8, 12],
  durationS: null,
  distanceM: null,
  restS: 90,
  isUnilateral: null,
  superset: null,
  warmups: 1,
  ...change,
});

const LIBRARY: Record<string, { key: string | null; name: string }> = {
  pulldown: { key: 'lat_pulldown', name: 'Ściąganie drążka' },
  mine: { key: null, name: 'Moje wiosłowanie' },
};
const describe_ = (id: string) => LIBRARY[id] ?? null;

const PLAN: SharablePlan = {
  name: 'Mój plan',
  days: [
    { name: 'Góra', weekdays: [1, 4], items: [item('pulldown'), item('mine'), item('gone')] },
    { name: 'Nogi', weekdays: [], items: [] },
  ],
};

describe('a snapshot of a plan', () => {
  it('names a library exercise by its key and one of the person by its name only', () => {
    const snapshot = toSnapshot(PLAN, describe_);
    expect(snapshot?.days[0]?.items.map(({ baseKey, name }) => [baseKey, name])).toEqual([
      ['lat_pulldown', 'Ściąganie drążka'],
      [null, 'Moje wiosłowanie'],
    ]);
  });

  it('carries how it is done and nothing of what was done', () => {
    const snapshot = toSnapshot(PLAN, describe_);
    expect(snapshot?.days[0]?.items[0]).toEqual({
      baseKey: 'lat_pulldown',
      name: 'Ściąganie drążka',
      setType: 'weight_reps',
      sets: 3,
      reps: [8, 12],
      durationS: null,
      distanceM: null,
      restS: 90,
      isUnilateral: false,
      superset: null,
      warmups: 1,
    });
  });

  it('leaves at home whatever else a plan item carries, such as its note', () => {
    const noted = { ...item('pulldown'), id: 'item-1', note: 'bolało kolano' };
    const snapshot = toSnapshot(
      { name: 'P', days: [{ name: 'D', weekdays: [], items: [noted] }] },
      describe_,
    );
    const shared = snapshot?.days[0]?.items[0] ?? {};
    expect('id' in shared || 'note' in shared).toBe(false);
  });

  it('keeps an empty day and the weekdays', () => {
    const snapshot = toSnapshot(PLAN, describe_);
    expect(snapshot?.days.map(({ name, weekdays }) => [name, weekdays])).toEqual([
      ['Góra', [1, 4]],
      ['Nogi', []],
    ]);
  });

  it('is nothing without a day', () => {
    expect(toSnapshot({ name: 'Pusty', days: [] }, describe_)).toBeNull();
  });

  it('stays within what the server takes', () => {
    const many = Array.from({ length: 60 }, () => item('pulldown', { superset: 'x'.repeat(30) }));
    const days = Array.from({ length: 20 }, (_, index) => ({
      name: `D${index}`,
      weekdays: [],
      items: many,
    }));
    const snapshot = toSnapshot({ name: 'Duży', days }, describe_);
    expect(snapshot?.days).toHaveLength(MOST_DAYS);
    expect(snapshot?.days[0]?.items).toHaveLength(MOST_ITEMS);
    expect(snapshot?.days[0]?.items[0]?.superset).toHaveLength(20);
  });
});

describe('the trainings of a week', () => {
  it('count a day done twice as two', () => {
    const snapshot = toSnapshot(PLAN, describe_);
    if (!snapshot) throw new Error('no snapshot');
    expect(trainingsOf(snapshot)).toEqual([
      { name: 'Góra', times: 2 },
      { name: 'Nogi', times: 1 },
    ]);
    expect(timesAWeek(snapshot)).toBe(3);
  });
});

describe('a copy for the recipient', () => {
  const shared = (change: Partial<SharedItem> = {}): SharedItem => ({
    baseKey: 'lat_pulldown',
    name: 'Ściąganie drążka',
    setType: 'weight_reps',
    sets: 4,
    reps: [6, 8],
    durationS: null,
    distanceM: null,
    restS: 120,
    isUnilateral: false,
    superset: 'A',
    warmups: 2,
    ...change,
  });
  const known = (one: SharedItem) => (one.baseKey ? { exerciseId: `ex-${one.baseKey}` } : null);
  const counter = () => {
    let count = 0;
    return () => `id-${(count += 1)}`;
  };

  it('has new identifiers and the recipient’s exercises', () => {
    const snapshot = {
      name: 'Plan',
      days: [{ name: 'Góra', weekdays: [2] as const, items: [shared()] }],
    };
    expect(copyOf(snapshot, known, counter())).toEqual({
      skipped: 0,
      days: [
        {
          id: 'id-2',
          name: 'Góra',
          weekdays: [2],
          items: [
            {
              id: 'id-1',
              exerciseId: 'ex-lat_pulldown',
              setType: 'weight_reps',
              sets: 4,
              reps: [6, 8],
              durationS: null,
              distanceM: null,
              restS: 120,
              isUnilateral: null,
              superset: 'A',
              warmups: 2,
              note: null,
            },
          ],
        },
      ],
    } satisfies ReturnType<typeof copyOf>);
  });

  it('keeps a one-sided exercise one-sided', () => {
    const snapshot = {
      name: 'Plan',
      days: [{ name: 'Nogi', weekdays: [], items: [shared({ isUnilateral: true })] }],
    };
    expect(copyOf(snapshot, known, counter()).days[0]?.items[0]?.isUnilateral).toBe(true);
  });

  it('leaves out what the library does not know, and a day of which nothing is known', () => {
    const unknown = shared({ baseKey: null, name: 'Czyjeś' });
    const snapshot = {
      name: 'Plan',
      days: [
        { name: 'Góra', weekdays: [], items: [shared(), unknown] },
        { name: 'Obce', weekdays: [], items: [unknown] },
        { name: 'Pusty', weekdays: [], items: [] },
      ],
    };
    const copy = copyOf(snapshot, known, counter());
    expect(copy.skipped).toBe(2);
    expect(copy.days.map(({ name, items }) => [name, items.length])).toEqual([
      ['Góra', 1],
      ['Pusty', 0],
    ]);
  });
});

describe('a link', () => {
  it('opens the plan in the app', () => {
    expect(appLinkOf('abcdefghijklmnopqrstuv')).toBe('forma://plan/share/abcdefghijklmnopqrstuv');
  });

  it.each([
    ['abcdefghijklmnopqrstuv', true],
    ['abc-EFG_hijklmnopqrst1', true],
    ['short', false],
    ['abcdefghijklmnopqrstu/', false],
    ['abcdefghijklmnopqrstuvw', false],
  ])('%s is a token: %s', (text, isToken) => {
    expect(isShareToken(text)).toBe(isToken);
  });
});
