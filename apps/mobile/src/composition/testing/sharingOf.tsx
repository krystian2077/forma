import type { ApiClient } from '@forma/api';
import type { ReactNode } from 'react';

import type { ExerciseCatalog } from '@/features/library';
import type { PlanServices } from '@/features/plan';
import { PlanSharingProvider } from '@/features/planSharing';
import { FakeSharingGateway } from '@/features/planSharing/testing/fakeSharingGateway';
import { START } from '@/features/workout/testing/setUpWorkout';

import { createPlanSharing } from '../createPlanSharing';
import { container } from './testContainer';

/** Sharing of the phone in a test, with a server in memory, and a page that can reach it. */
export function sharingOf(plan: PlanServices, catalog: ExerciseCatalog) {
  const sharingServer = new FakeSharingGateway(() => START);
  let count = 0;
  const sharing = createPlanSharing({
    plan,
    catalog,
    api: {} as ApiClient,
    ids: { next: () => `shared-${(count += 1)}` },
    clock: container.clock,
    gateway: sharingServer,
  });
  const wrap = (page: ReactNode) => (
    <PlanSharingProvider account={{ sharing }}>{page}</PlanSharingProvider>
  );
  return { sharing, sharingServer, wrap };
}
