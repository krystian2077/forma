import type { TableName } from '@forma/api';

import type { AnyPayload } from './rows';

/** What ending a workout writes. The same fields as `SESSION_END` on the server. */
const END_FIELDS = ['status', 'ended_at', 'duration_s'] as const;

const isRunning = (status: unknown): boolean => status === 'active';

/**
 * A workout ends once (ADR 0049). When a row from the server still calls a workout running that
 * this phone has ended, the end stays: returns the fields to keep, or `null` when nothing clashes.
 */
export function endToKeep(
  table: TableName,
  local: AnyPayload | undefined,
  incoming: AnyPayload,
): AnyPayload | null {
  if (table !== 'sessions' || !local || local['deleted_at'] != null) return null;
  if (isRunning(local['status']) || !isRunning(incoming['status'])) return null;
  return endOf(local);
}

/** The other way round: a late row that ends a workout still running here, or on the server. */
export function endsRunning(table: TableName, stored: AnyPayload, late: AnyPayload): boolean {
  return (
    table === 'sessions' &&
    isRunning(stored['status']) &&
    late['status'] != null &&
    !isRunning(late['status'])
  );
}

export function endOf(payload: AnyPayload): AnyPayload {
  return Object.fromEntries(END_FIELDS.map((field) => [field, payload[field] ?? null]));
}
