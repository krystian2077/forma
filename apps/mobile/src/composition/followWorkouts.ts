import { createId } from '@/core/domain/Id';
import type { SessionRepository, WorkoutStore } from '@/features/workout';
import type { LocalDatabase } from '@/platform/db/LocalDatabase';

interface Dependencies {
  readonly local: LocalDatabase;
  readonly workout: WorkoutStore;
  readonly sessions: SessionRepository;
  readonly timers: { after(milliseconds: number, work: () => void): unknown };
}

/** A workout that another phone started, or ended, shows up here as well; no question asked. */
export function followWorkouts({ local, workout, sessions, timers }: Dependencies): () => void {
  const isEnded = (id: string) => sessions.find(createId(id))?.status !== 'active';
  return local.subscribe((tables) => {
    if (!tables.has('sessions')) return;
    if (!workout.view()) {
      workout.reload();
      return;
    }
    // After the work at hand, which may be this very phone ending it.
    timers.after(0, () => {
      const running = workout.view();
      if (running && isEnded(running.id)) workout.reload();
    });
  });
}
