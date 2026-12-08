import { asc, isNull } from 'drizzle-orm';

import type { IdGenerator } from '@/core/application/IdGenerator';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';
import { proposals } from '@/platform/db/schema/plan';

import type { Answer, ProposalRepository, Status } from '../application/ProposalStore';
import { upgradeKey, type Proposal } from '../domain/rules';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly ids: IdGenerator;
}

type Row = typeof proposals.$inferSelect;

const STATUSES: readonly string[] = ['accepted', 'dismissed', 'snoozed'] satisfies Status[];

/** A newer version of the app may have kept a kind this one does not know. */
function toAnswer({ id, payload, status, resolved_at, undo_payload }: Row): Answer[] {
  // A lighter week is about the whole plan; everything else is about one place in it.
  const isAbout = typeof payload['itemId'] === 'string' || payload['kind'] === 'deload';
  const isKnown = typeof payload['key'] === 'string' && isAbout;
  if (!isKnown || !STATUSES.includes(status) || resolved_at === null) return [];
  return [
    {
      id,
      proposal: upgradeKey(payload as unknown as Proposal),
      status: status as Status,
      at: resolved_at,
      undo: undo_payload,
    },
  ];
}

export function createSqliteProposals({ local, ids }: Dependencies): ProposalRepository {
  return {
    all: () =>
      local.db
        .select()
        .from(proposals)
        .where(isNull(proposals.deleted_at))
        .orderBy(asc(proposals.resolved_at), asc(proposals.id))
        .all()
        .flatMap(toAnswer),
    keep({ proposal, status, at, undo }) {
      local.save('proposals', ids.next(), {
        created_at: at,
        kind: proposal.kind,
        payload: proposal as unknown as Row['payload'],
        status,
        resolved_at: at,
        undo_payload: undo as Row['undo_payload'],
      });
    },
    remove: (id) => local.remove('proposals', id),
    subscribe: (listener) =>
      local.subscribe((tables) => {
        if (tables.has('proposals')) listener();
      }),
  };
}
