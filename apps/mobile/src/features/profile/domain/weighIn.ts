/** "07:30" for a reminder at that time, "" for none. */
export const WEIGH_IN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** The days a reminder rings, today first: never on a day that has its measurement already. */
export function weighInDays(
  today: string,
  isWeighed: (date: string) => boolean,
  count = 7,
): readonly string[] {
  const start = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: count }, (_, index) =>
    new Date(start + index * 86_400_000).toISOString().slice(0, 10),
  ).filter((date) => !isWeighed(date));
}
