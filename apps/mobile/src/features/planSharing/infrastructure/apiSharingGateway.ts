import type { ApiClient, Schemas } from '@forma/api';

import type { IsoWeekday } from '@/core/domain/LocalDate';
import { err, ok, type Result } from '@/core/domain/Result';

import type { OpenError, ShareError, SharingGateway } from '../application/ports';
import type { PlanSnapshot, SharedItem } from '../domain/snapshot';

const NOT_FOUND = 404;
const CONFLICT = 409;

const toWireItem = ({ reps, ...item }: SharedItem): Schemas['SharedExercise'] => ({
  base_key: item.baseKey,
  name: item.name,
  set_type: item.setType,
  sets: item.sets,
  reps_min: reps?.[0] ?? null,
  reps_max: reps?.[1] ?? null,
  duration_s: item.durationS,
  distance_m: item.distanceM,
  rest_s: item.restS,
  unilateral: item.isUnilateral,
  superset_group: item.superset,
  warmup_sets: item.warmups,
});

export const toWire = ({ name, days }: PlanSnapshot): Schemas['PlanSnapshot'] => ({
  name,
  days: days.map((day) => ({
    ...day,
    weekdays: [...day.weekdays],
    items: day.items.map(toWireItem),
  })),
});

const isWeekday = (value: number): value is IsoWeekday =>
  Number.isInteger(value) && value >= 1 && value <= 7;

const fromWireItem = (item: Schemas['SharedExercise']): SharedItem => ({
  baseKey: item.base_key ?? null,
  name: item.name,
  setType: item.set_type,
  sets: item.sets,
  reps: item.reps_min != null && item.reps_max != null ? [item.reps_min, item.reps_max] : null,
  durationS: item.duration_s ?? null,
  distanceM: item.distance_m ?? null,
  restS: item.rest_s ?? null,
  isUnilateral: item.unilateral,
  superset: item.superset_group ?? null,
  warmups: item.warmup_sets ?? 0,
});

export const fromWire = ({ name, days }: Schemas['PlanSnapshot']): PlanSnapshot => ({
  name,
  days: days.map((day) => ({
    name: day.name,
    weekdays: day.weekdays.filter(isWeekday),
    items: day.items.map(fromWireItem),
  })),
});

/** A request that never reached the server throws: then there is no connection. */
async function orOffline<T, E extends string>(
  work: () => Promise<Result<T, E>>,
): Promise<Result<T, E | 'Offline'>> {
  try {
    return await work();
  } catch {
    return err('Offline');
  }
}

export const createApiSharingGateway = (api: ApiClient): SharingGateway => ({
  share: (snapshot) =>
    orOffline<{ token: string; url: string; expiresAt: number }, ShareError>(async () => {
      const body = { plan_snapshot: toWire(snapshot) };
      const { data, response } = await api.POST('/api/v1/plans/share', { body });
      if (data)
        return ok({ token: data.token, url: data.url, expiresAt: Date.parse(data.expires_at) });
      return err(response.status === CONFLICT ? 'TooMany' : 'Unavailable');
    }),

  open: (token) =>
    orOffline<{ snapshot: PlanSnapshot; expiresAt: number }, OpenError>(async () => {
      const params = { path: { token } };
      const { data, response } = await api.GET('/api/v1/plans/share/{token}', { params });
      if (data)
        return ok({
          snapshot: fromWire(data.plan_snapshot),
          expiresAt: Date.parse(data.expires_at),
        });
      return err(response.status === NOT_FOUND ? 'Gone' : 'Unavailable');
    }),
});
