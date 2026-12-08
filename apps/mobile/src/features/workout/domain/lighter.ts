/** A lighter week: half of the planned sets, rounded up, and one at least (docs/09 §6.4). */
export const halved = (sets: number): number => Math.max(1, Math.ceil(sets / 2));
