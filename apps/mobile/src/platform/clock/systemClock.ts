import type { Clock } from '@/core/application/Clock';

export const systemClock: Clock = { now: () => new Date() };
