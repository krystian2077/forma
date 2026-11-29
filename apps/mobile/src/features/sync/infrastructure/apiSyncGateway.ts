import type { ApiClient, PulledRecord, Schemas } from '@forma/api';

import { err, ok, type Result } from '@/core/domain/Result';

import type {
  ConnectionError,
  IncomingRecord,
  OutgoingChange,
  Settlement,
  SyncGateway,
} from '../application/ports';

const UNREADABLE = new Set([400, 413, 422]);
const UNAUTHORIZED = 401;

const failureOf = (status: number): ConnectionError =>
  status === UNAUTHORIZED ? 'SignedOut' : 'ServerFailed';

const toWire = ({ table, id, op, updatedAt, payload }: OutgoingChange): Schemas['ChangeIn'] => ({
  table,
  id,
  op,
  updated_at: updatedAt,
  payload: payload && { ...payload },
});

function settlementsOf(
  changes: readonly OutgoingChange[],
  { accepted, rejected }: Schemas['PushOut'],
): Settlement[] {
  const seqAt = (index: number) => changes[index]?.seq ?? 0;
  return [
    ...accepted.map(({ index }) => ({ seq: seqAt(index), kind: 'drop' as const })),
    ...rejected.map(({ index, code }): Settlement =>
      code === 'stale'
        ? { seq: seqAt(index), kind: 'drop' }
        : { seq: seqAt(index), kind: 'park', reason: code },
    ),
  ];
}

const toRecord = (record: PulledRecord): IncomingRecord => ({
  table: record.table,
  id: record.id,
  version: record.version,
  updatedAt: record.updated_at,
  deletedAt: record.deleted_at,
  payload: record.payload as IncomingRecord['payload'],
});

async function unlessOffline<T, E extends string>(
  work: () => Promise<Result<T, E>>,
): Promise<Result<T, E | 'Offline'>> {
  try {
    return await work();
  } catch {
    return err('Offline');
  }
}

export const createApiSyncGateway = (api: ApiClient): SyncGateway => ({
  push: (changes) =>
    unlessOffline(async () => {
      const body = { changes: changes.map(toWire) };
      const { data, response } = await api.POST('/api/v1/sync/push', { body });
      if (data) return ok(settlementsOf(changes, data));
      return err(UNREADABLE.has(response.status) ? 'BatchRefused' : failureOf(response.status));
    }),

  pull: (cursor) =>
    unlessOffline(async () => {
      const params = cursor ? { query: { cursor } } : {};
      const { data, error, response } = await api.GET('/api/v1/sync/pull', { params });
      if (data) {
        const records = data.changes.map(toRecord);
        return ok({ records, cursor: data.cursor, hasMore: data.has_more });
      }
      if (error?.error.code === 'server_restored') return err('ServerRestored');
      if (error?.error.code === 'cursor_expired') return err('CursorExpired');
      return err(failureOf(response.status));
    }),
});
