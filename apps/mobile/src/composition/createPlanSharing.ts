import type { ApiClient } from '@forma/api';

import type { Clock } from '@/core/application/Clock';
import type { IdGenerator } from '@/core/application/IdGenerator';
import type { ExerciseCatalog } from '@/features/library';
import type { PlanServices } from '@/features/plan';
import { createApiSharingGateway, PlanSharing, type SharingGateway } from '@/features/planSharing';

interface Dependencies {
  readonly plan: PlanServices;
  readonly catalog: ExerciseCatalog;
  readonly api: ApiClient;
  readonly ids: IdGenerator;
  readonly clock: Clock;
  /** The preview brings one that never talks to a server. */
  readonly gateway?: SharingGateway;
}

const sameName = (a: string, b: string) => a.localeCompare(b, 'pl', { sensitivity: 'base' }) === 0;

/** Joins sharing with the plan and the library: neither knows the other one. */
export function createPlanSharing({ plan, catalog, api, ids, clock, gateway }: Dependencies) {
  return new PlanSharing({
    plans: {
      current: () => plan.store.plan(),
      keep: (name, days) => plan.store.keepShared(name, days),
    },
    exercises: {
      describe(exerciseId) {
        const found = catalog.find(exerciseId);
        if (!found) return null;
        return { key: found.isOwn ? null : found.key, name: found.namePl };
      },
      resolve(key, name) {
        const all = catalog.all();
        const found =
          (key === null ? undefined : all.find((one) => !one.isOwn && one.key === key)) ??
          all.find((one) => sameName(one.namePl, name));
        return found ? { exerciseId: found.id } : null;
      },
    },
    gateway: gateway ?? createApiSharingGateway(api),
    ids,
    clock,
  });
}
