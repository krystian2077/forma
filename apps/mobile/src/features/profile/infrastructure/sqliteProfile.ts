import { and, asc, eq, isNotNull, isNull } from 'drizzle-orm';

import type { IdGenerator } from '@/core/application/IdGenerator';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { profile } from '@/platform/db/schema/account';
import { bodyMeasurements } from '@/platform/db/schema/wellbeing';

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
export function createSqliteBodyWeight({ local, ids, now }: WeightDependencies): BodyWeight {
  const isOwn = and(
    isNull(bodyMeasurements.deleted_at),
    isNotNull(bodyMeasurements.weight_g),
    eq(bodyMeasurements.source, 'manual'),
  );
  const rows = () =>
    local.db.select().from(bodyMeasurements).where(isOwn).orderBy(asc(bodyMeasurements.date)).all();
  let cached: ReturnType<BodyWeight['all']> | null = null;
  const listeners = new Set<() => void>();
  local.subscribe((tables) => {
    if (!tables.has('body_measurements')) return;
    cached = null;
    listeners.forEach((listener) => listener());
  });
  return {
    all() {
      cached ??= rows().flatMap(({ date, weight_g: grams }) =>
        grams === null ? [] : [{ date, grams }],
      );
      return cached;
    },
    save(date, grams) {
      const found = rows().find((row) => row.date === date);
      local.save('body_measurements', found?.id ?? ids.next(), {
        created_at: found?.created_at ?? now(),
        date,
        weight_g: grams,
        waist_mm: found?.waist_mm ?? null,
        source: 'manual',
      });
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
