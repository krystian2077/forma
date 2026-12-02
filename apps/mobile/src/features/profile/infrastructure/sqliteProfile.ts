import { and, asc, eq, isNull } from 'drizzle-orm';

import type { IdGenerator } from '@/core/application/IdGenerator';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { profile } from '@/platform/db/schema/account';
import { bodyMeasurements } from '@/platform/db/schema/wellbeing';

import { COLUMNS, PARTS } from '../domain/circumference';
import type { BodyWeight } from '../application/BodyWeight';
import type { ProfileRepository } from '../application/ProfileStore';

const FIRST_STEP = 'name';

export function createSqliteProfile(local: LocalDatabase, userId: string): ProfileRepository {
  const row = () => local.db.select().from(profile).where(isNull(profile.deleted_at)).get();
  return {
    read() {
      const found = row();
      return found
        ? {
            name: found.display_name,
            heightMm: found.height_mm,
            goal: found.goal,
            since: found.created_at,
            onboardingStep: found.onboarding_step,
          }
        : null;
    },
    write(change) {
      const found = row();
      if (!found) return;
      const { id, updated_at: _at, version: _version, deleted_at: _deleted, ...payload } = found;
      const { name, heightMm, goal, onboardingStep } = change;
      local.save('profile', id, {
        ...payload,
        ...(name === undefined ? {} : { display_name: name.trim() }),
        ...(heightMm === undefined ? {} : { height_mm: heightMm }),
        ...(goal === undefined ? {} : { goal }),
        ...(onboardingStep === undefined ? {} : { onboarding_step: onboardingStep }),
      });
    },
    create(name, since) {
      local.save('profile', userId, {
        created_at: since,
        display_name: name,
        weight_unit: 'kg',
        distance_unit: 'km',
        locale: 'pl',
        onboarding_step: FIRST_STEP,
      });
    },
    subscribe: (listener) =>
      local.subscribe((tables) => {
        if (tables.has('profile')) listener();
      }),
  };
}

interface WeightDependencies {
  readonly local: LocalDatabase;
  readonly ids: IdGenerator;
  readonly now: () => number;
}

/** Only what was typed by hand; what came from Apple Health is never touched or sent. */
const NONE = Object.fromEntries(Object.values(COLUMNS).map((column) => [column, null]));

type MeasurementRow = typeof bodyMeasurements.$inferSelect;

/** What a row holds besides the weight, so that saving one never clears the other. */
const circumferencesOf = (row: MeasurementRow | undefined) =>
  Object.fromEntries(
    Object.values(COLUMNS).map((column) => [column, row ? Reflect.get(row, column) : null]),
  );

/** Weight and circumferences of a day share a row; Apple Health stays out of it. */
export function createSqliteBodyWeight({ local, ids, now }: WeightDependencies): BodyWeight {
  const isOwn = and(isNull(bodyMeasurements.deleted_at), eq(bodyMeasurements.source, 'manual'));
  const rows = () =>
    local.db.select().from(bodyMeasurements).where(isOwn).orderBy(asc(bodyMeasurements.date)).all();
  let weights: ReturnType<BodyWeight['all']> | null = null;
  let tapes: ReturnType<BodyWeight['circumferences']> | null = null;
  const listeners = new Set<() => void>();
  local.subscribe((tables) => {
    if (!tables.has('body_measurements')) return;
    weights = null;
    tapes = null;
    listeners.forEach((listener) => listener());
  });
  const write = (date: string, change: Record<string, number | null>) => {
    const found = rows().find((row) => row.date === date);
    local.save('body_measurements', found?.id ?? ids.next(), {
      ...NONE,
      created_at: found?.created_at ?? now(),
      date,
      weight_g: found?.weight_g ?? null,
      ...circumferencesOf(found),
      ...change,
      source: 'manual',
    });
  };
  return {
    all() {
      weights ??= rows().flatMap(({ date, weight_g: grams }) =>
        grams === null ? [] : [{ date, grams }],
      );
      return weights;
    },
    save: (date, grams) => write(date, { weight_g: grams }),
    circumferences() {
      tapes ??= rows().flatMap((row) =>
        PARTS.flatMap((part) => {
          const mm: unknown = Reflect.get(row, COLUMNS[part]);
          return typeof mm === 'number' ? [{ date: row.date, part, mm }] : [];
        }),
      );
      return tapes;
    },
    measure: (date, part, mm) => write(date, { [COLUMNS[part]]: mm }),
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
