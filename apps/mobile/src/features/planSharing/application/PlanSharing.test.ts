import type { CopiedDay, SharablePlan } from '../domain/snapshot';
import { FakeSharingGateway } from '../testing/fakeSharingGateway';
import { PlanSharing } from './PlanSharing';
import type { SharingExercises } from './ports';

const NOW = Date.UTC(2026, 11, 7);
const DAY = 24 * 60 * 60 * 1000;

const item = (exerciseId: string) => ({
  exerciseId,
  setType: 'weight_reps' as const,
  sets: 3,
  reps: [8, 12] as const,
  durationS: null,
  distanceM: null,
  restS: null,
  isUnilateral: null,
  superset: null,
  warmups: 0,
});

/** One phone: its plan, its library and what it kept. */
function phone(gateway: FakeSharingGateway, library: Record<string, string | null>) {
  let plan: SharablePlan | null = null;
  let now = NOW;
  const kept: { name: string; days: readonly CopiedDay[] }[] = [];
  const exercises: SharingExercises = {
    describe: (id) => (id in library ? { key: library[id] ?? null, name: `Nazwa ${id}` } : null),
    resolve: (key, name) => {
      const id = Object.keys(library).find(
        (one) => (key !== null && library[one] === key) || `Nazwa ${one}` === name,
      );
      return id ? { exerciseId: id } : null;
    },
  };
  let count = 0;
  const sharing = new PlanSharing({
    plans: { current: () => plan, keep: (name, days) => void kept.push({ name, days }) },
    exercises,
    gateway,
    ids: { next: () => `new-${(count += 1)}` },
    clock: { now: () => new Date(now) },
  });
  return {
    sharing,
    kept,
    setPlan: (next: SharablePlan | null) => void (plan = next),
    advance: (milliseconds: number) => void (now += milliseconds),
  };
}

const PLAN: SharablePlan = {
  name: 'Mój plan',
  days: [{ name: 'Góra', weekdays: [1, 4], items: [item('a'), item('own')] }],
};

function setUp() {
  const server = new FakeSharingGateway(() => NOW);
  const anna = phone(server, { a: 'lat_pulldown', own: null });
  const bob = phone(server, { b: 'lat_pulldown' });
  anna.setPlan(PLAN);
  return { server, anna, bob };
}

async function linkOf(sharing: PlanSharing): Promise<string> {
  const made = await sharing.link();
  if (!made.ok) throw new Error(made.error);
  return made.value.token;
}

describe('sending a plan', () => {
  it('gives a link to the plan without history', async () => {
    const { anna, server } = setUp();
    const token = await linkOf(anna.sharing);
    expect(server.shared.get(token)?.days[0]?.items.map(({ name }) => name)).toEqual([
      'Nazwa a',
      'Nazwa own',
    ]);
  });

  it('gives the same link for the same plan, and a new one after a change', async () => {
    const { anna, server } = setUp();
    const first = await linkOf(anna.sharing);
    expect(await linkOf(anna.sharing)).toBe(first);
    anna.setPlan({ ...PLAN, name: 'Inny' });
    expect(await linkOf(anna.sharing)).not.toBe(first);
    expect(server.shared.size).toBe(2);
  });

  it('makes a new link when the old one has expired', async () => {
    const { anna } = setUp();
    const first = await linkOf(anna.sharing);
    anna.advance(91 * DAY);
    expect(await linkOf(anna.sharing)).not.toBe(first);
  });

  it('says why there is no link', async () => {
    const { anna, server } = setUp();
    server.failure = 'Offline';
    expect(await anna.sharing.link()).toEqual({ ok: false, error: 'Offline' });
    anna.setPlan(null);
    expect(await anna.sharing.link()).toEqual({ ok: false, error: 'NoPlan' });
  });

  it('does not remember a failure', async () => {
    const { anna, server } = setUp();
    server.failure = 'Unavailable';
    await anna.sharing.link();
    server.failure = null;
    expect((await anna.sharing.link()).ok).toBe(true);
  });
});

describe('receiving a plan', () => {
  it('shows it and keeps a copy in the archive', async () => {
    const { anna, bob } = setUp();
    const opened = await bob.sharing.open(await linkOf(anna.sharing));
    if (!opened.ok) throw new Error(opened.error);
    expect(opened.value.snapshot.name).toBe('Mój plan');
    expect(bob.sharing.unknownIn(opened.value.snapshot)).toBe(1);
    expect(bob.kept).toEqual([]);
    expect(bob.sharing.keep(opened.value.snapshot)).toEqual({ ok: true, value: { skipped: 1 } });
    expect(bob.kept).toMatchObject([
      {
        name: 'Mój plan',
        days: [{ name: 'Góra', weekdays: [1, 4], items: [{ exerciseId: 'b' }] }],
      },
    ]);
  });

  it('finds an exercise of the sender’s own by its name', async () => {
    const { anna, server } = setUp();
    const carol = phone(server, { mine: null, own: null });
    const opened = await carol.sharing.open(await linkOf(anna.sharing));
    if (!opened.ok) throw new Error(opened.error);
    expect(carol.sharing.keep(opened.value.snapshot)).toEqual({ ok: true, value: { skipped: 1 } });
    expect(carol.kept[0]?.days[0]?.items.map(({ exerciseId }) => exerciseId)).toEqual(['own']);
  });

  it('keeps nothing when nothing is known', async () => {
    const { anna, server } = setUp();
    const dave = phone(server, {});
    const opened = await dave.sharing.open(await linkOf(anna.sharing));
    if (!opened.ok) throw new Error(opened.error);
    expect(dave.sharing.keep(opened.value.snapshot)).toEqual({ ok: false, error: 'NothingKnown' });
    expect(dave.kept).toEqual([]);
  });

  it('says that a revoked link is gone, and does not ask about one that cannot exist', async () => {
    const { anna, bob, server } = setUp();
    const token = await linkOf(anna.sharing);
    server.revoke(token);
    expect(await bob.sharing.open(token)).toEqual({ ok: false, error: 'Gone' });
    server.openFailure = 'Offline';
    expect(await bob.sharing.open('../../admin')).toEqual({ ok: false, error: 'Gone' });
    expect(await bob.sharing.open(token)).toEqual({ ok: false, error: 'Offline' });
  });
});
