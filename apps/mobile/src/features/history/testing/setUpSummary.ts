import { award } from '../application/award';
import { summaryOf } from '../application/summary';
import { setUpHistory } from './setUpHistory';

export const three = (kg: number, reps = 10) =>
  [
    [kg, reps],
    [kg, reps],
    [kg, reps],
  ] as const;

export function setUp({ isWeekFull = false } = {}) {
  const world = setUpHistory();
  world.addPlanDay('upper', ['row', 'press']);
  const give = (id: string) =>
    award({ repository: world.repository, isWeekFull: () => isWeekFull }, id);
  const summary = (id: string) => {
    const found = summaryOf(world.repository, id);
    if (!found) throw new Error(`No workout ${id}`);
    return found;
  };
  const earned = (id: string) =>
    summary(id).badges.map(({ kind, level }) => (level === null ? kind : `${kind} ${level}`));
  return { ...world, give, summary, earned };
}
