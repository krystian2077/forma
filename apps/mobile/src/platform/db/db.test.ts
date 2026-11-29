import { readFileSync } from 'node:fs';
import path from 'node:path';

import type { Payload, TableName } from '@forma/api';
import SqliteDatabase from 'better-sqlite3';
import { getTableColumns, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/better-sqlite3';

import { migrate } from './migrate';
import { MIGRATIONS } from './migrations';
import { outbox, TABLE_ORDER } from './schema/sync';
import { plans } from './schema/plan';
import { bodyMeasurements } from './schema/wellbeing';
import { syncedTables } from './syncedTables';
import { createLocalDatabase, createTestDatabase } from './testing/createTestDatabase';

type Own = 'id' | 'updated_at' | 'deleted_at' | 'version';
type Row<Table extends TableName> = Omit<(typeof syncedTables)[Table]['$inferSelect'], Own>;
// Apple Health rows are local, so that one column is deliberately wider than the API.
type Wider<Table> = Table extends 'body_measurements' ? 'source' : never;
type SameFields<Table extends TableName> = [keyof Row<Table>] extends [keyof Payload<Table>]
  ? [keyof Payload<Table>] extends [keyof Row<Table>]
    ? Omit<Row<Table>, Wider<Table>> extends Omit<Payload<Table>, Wider<Table>>
      ? true
      : false
    : false
  : false;

// The compiler is the test: a column that drifts away from the API does not build.
const matchesApi: { readonly [Table in TableName]: SameFields<Table> } = {
  profile: true,
  settings: true,
  screen_layouts: true,
  exercises: true,
  user_exercise_prefs: true,
  plans: true,
  plan_days: true,
  plan_items: true,
  proposals: true,
  sessions: true,
  session_exercises: true,
  sets: true,
  records: true,
  badges: true,
  body_measurements: true,
  supplements: true,
  supplement_logs: true,
  recipes: true,
  reminders: true,
};

const plan = (name: string): Payload<'plans'> => ({
  created_at: 1,
  name,
  source: 'own',
  status: 'active',
});

const entries = (db: ReturnType<typeof createTestDatabase>) => db.select().from(outbox).all();

describe('schema', () => {
  it('has every table of the API, in the order in which changes are sent', () => {
    expect([...TABLE_ORDER].sort()).toEqual(Object.keys(matchesApi).sort());
    expect(Object.keys(syncedTables)).toEqual(TABLE_ORDER);
  });

  it('is what the migrations build', () => {
    const db = createTestDatabase();
    for (const [name, table] of Object.entries(syncedTables)) {
      const built = db.all<{ name: string }>(sql.raw(`PRAGMA table_info(${name})`));
      expect(built.map((column) => column.name)).toEqual(Object.keys(getTableColumns(table)));
    }
  });

  it('embeds exactly the generated SQL', () => {
    const folder = path.join(__dirname, 'migrations');
    const journal = JSON.parse(readFileSync(path.join(folder, 'meta/_journal.json'), 'utf8')) as {
      entries: { tag: string }[];
    };
    const files = journal.entries.map(({ tag }) =>
      readFileSync(path.join(folder, `${tag}.sql`), 'utf8')
        .replaceAll('\r\n', '\n')
        .trim(),
    );
    expect(MIGRATIONS).toEqual(files);
  });
});

describe('migrate', () => {
  const steps = ['CREATE TABLE a (x)', 'ALTER TABLE a ADD COLUMN y'];
  const open = () => drizzle(new SqliteDatabase(':memory:'));

  it('continues from the version it finds, after a backup, and keeps the data', () => {
    const db = open();
    const backUp = jest.fn();
    migrate(db, backUp, steps.slice(0, 1));
    db.run(sql`INSERT INTO a VALUES (1)`);
    expect(backUp).not.toHaveBeenCalled();
    migrate(db, backUp, steps);
    migrate(db, backUp, steps);
    expect(backUp).toHaveBeenCalledTimes(1);
    expect(db.all(sql`SELECT * FROM a`)).toEqual([{ x: 1, y: null }]);
  });

  it('leaves nothing behind when a step fails', () => {
    const db = open();
    const broken = 'CREATE TABLE b (x)--> statement-breakpoint\nnonsense';
    expect(() => migrate(db, jest.fn(), [...steps, broken])).toThrow();
    expect(db.all(sql`SELECT name FROM sqlite_master`)).toEqual([{ name: 'a' }]);
    expect(db.get(sql`PRAGMA user_version`)).toEqual({ user_version: 2 });
  });
});

describe('LocalDatabase', () => {
  it('writes the row together with its outbox entry', () => {
    const { local, db } = createLocalDatabase(1000);
    local.save('plans', 'p', plan('A'));
    expect(db.select().from(plans).get()).toMatchObject({ id: 'p', name: 'A', updated_at: 1000 });
    expect(entries(db)).toMatchObject([
      { table: 'plans', id: 'p', op: 'upsert', updated_at: 1000, payload: plan('A') },
    ]);
  });

  it('keeps one entry per record and numbers every edit anew', () => {
    const { local, db } = createLocalDatabase();
    local.save('plans', 'p', plan('A'));
    const first = entries(db)[0]?.seq ?? 0;
    local.save('plans', 'p', plan('B'));
    expect(entries(db)).toMatchObject([{ payload: { name: 'B' } }]);
    expect(entries(db)[0]?.seq).toBeGreaterThan(first);
  });

  it('never reuses a number, even after the outbox was emptied', () => {
    const { local, db } = createLocalDatabase();
    local.save('plans', 'p', plan('A'));
    const first = entries(db)[0]?.seq ?? 0;
    db.delete(outbox).run();
    local.save('plans', 'p', plan('B'));
    expect(entries(db)[0]?.seq).toBeGreaterThan(first);
  });

  it('moves time forward even when the clock goes back', () => {
    const { local, db, setTime } = createLocalDatabase(1000);
    local.save('plans', 'p', plan('A'));
    setTime(500);
    local.save('plans', 'p', plan('B'));
    expect(entries(db)[0]?.updated_at).toBe(1001);
    local.remove('plans', 'p');
    expect(entries(db)[0]).toMatchObject({ op: 'delete', updated_at: 1002, payload: null });
  });

  it('clears a field left out of the new payload', () => {
    const { local, db } = createLocalDatabase();
    local.save('plans', 'p', { ...plan('A'), length_weeks: 8 });
    local.save('plans', 'p', plan('A'));
    expect(db.select().from(plans).get()?.length_weeks).toBeNull();
  });

  it('keeps the content of a removed row and brings it back on the next save', () => {
    const { local, db } = createLocalDatabase(1000);
    local.save('plans', 'p', plan('A'));
    local.remove('plans', 'p');
    const removed = db.select().from(plans).get();
    expect(removed).toMatchObject({ name: 'A', deleted_at: 1001, updated_at: 1001 });
    local.remove('plans', 'p');
    expect(entries(db)).toMatchObject([{ updated_at: 1001 }]);
    local.save('plans', 'p', plan('A'));
    expect(db.select().from(plans).get()?.deleted_at).toBeNull();
    expect(entries(db)).toMatchObject([{ op: 'upsert' }]);
  });

  it('ignores the removal of a record it does not have', () => {
    const { local, db } = createLocalDatabase();
    local.remove('plans', 'p');
    expect(entries(db)).toEqual([]);
  });

  it('stores the value of a setting whatever its type', () => {
    const { local, db } = createLocalDatabase();
    const values = [true, 'pink', 3, null, { a: [1] }];
    values.forEach((value, index) =>
      local.save('settings', `s${index}`, { created_at: 1, key: 'k', value }),
    );
    expect(
      db
        .select()
        .from(syncedTables.settings)
        .all()
        .map((row) => row.value),
    ).toEqual(values);
  });

  it('leaves neither the row nor the entry when a transaction fails half-way', () => {
    const { local, db } = createLocalDatabase();
    const heard = jest.fn();
    local.subscribe(heard);
    expect(() =>
      local.transaction(() => {
        local.save('plans', 'p', plan('A'));
        throw new Error('killed');
      }),
    ).toThrow('killed');
    expect(db.select().from(plans).all()).toEqual([]);
    expect(entries(db)).toEqual([]);
    expect(heard).not.toHaveBeenCalled();
    local.save('plans', 'p', plan('A'));
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('reports a transaction once, with all its tables, until unsubscribed', () => {
    const { local } = createLocalDatabase();
    const heard: string[][] = [];
    const stop = local.subscribe((tables) => heard.push([...tables]));
    local.transaction(() => {
      local.save('plans', 'p', plan('A'));
      local.save('settings', 's', { created_at: 1, key: 'k', value: 1 });
    });
    stop();
    local.save('plans', 'p', plan('B'));
    expect(heard).toEqual([['plans', 'settings']]);
  });
});

describe('health data', () => {
  const fromHealth = {
    created_at: 1,
    date: '2026-11-29',
    weight_g: 60_000,
    source: 'health_local',
  };

  it('is refused by the compiler and by the database', () => {
    const { local, db } = createLocalDatabase();
    expect(() =>
      // @ts-expect-error the first barrier is the type: only 'manual' may be saved this way
      local.save('body_measurements', 'm', fromHealth),
    ).toThrow();
    expect(db.select().from(bodyMeasurements).all()).toEqual([]);
    expect(entries(db)).toEqual([]);
  });

  it.each(['local_health_samples', 'body_photos', 'unknown'])('%s cannot be queued', (table) => {
    const db = createTestDatabase();
    expect(() =>
      db.run(
        sql`INSERT INTO sync_outbox (table_name, id, op, updated_at) VALUES (${table}, 'x', 'upsert', 1)`,
      ),
    ).toThrow(
      expect.objectContaining({
        cause: expect.objectContaining({ code: 'SQLITE_CONSTRAINT_CHECK' }),
      }),
    );
  });

  it('cannot be queued without naming its source', () => {
    const db = createTestDatabase();
    expect(() =>
      db
        .insert(outbox)
        .values({ table: 'body_measurements', id: 'm', op: 'upsert', payload: {}, updated_at: 1 })
        .run(),
    ).toThrow();
  });
});
