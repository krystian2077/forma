import { and, eq, gte } from 'drizzle-orm';

import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { bodyMeasurements } from '@/platform/db/schema/wellbeing';

import type { HealthWeights } from '../application/AppleHealth';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly now: () => number;
}

const SOURCE = 'health_local';

/**
 * Written past `LocalDatabase.save` on purpose: these rows have no outbox entry, no backup and no
 * export (rule 7). The outbox would refuse them anyway (`sync_outbox_no_health_data`).
 */
export function createSqliteHealthWeights({ local, now }: Dependencies): HealthWeights {
  return {
    replace(since, days) {
      local.transaction(() => {
        const at = now();
        local.db
          .delete(bodyMeasurements)
          .where(and(eq(bodyMeasurements.source, SOURCE), gte(bodyMeasurements.date, since)))
          .run();
        for (const { date, grams } of days) {
          local.db
            .insert(bodyMeasurements)
            .values({
              id: `health-${date}`,
              created_at: at,
              updated_at: at,
              date,
              weight_g: grams,
              source: SOURCE,
            })
            .onConflictDoUpdate({
              target: bodyMeasurements.id,
              set: { weight_g: grams, updated_at: at },
            })
            .run();
        }
        local.touch('body_measurements');
      });
    },
  };
}
