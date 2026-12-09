import * as AppIntents from 'expo-app-intents';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useVoiceEntry } from '@/features/voice';
import { useOverview, useWorkoutStore } from '@/features/workout';

import { useModules } from '../modules';
import { intentAction, type IntentAction, type IntentContext } from './intentAction';

/** Reads the app at the moment a shortcut arrives, not at the last render. */
function useIntentContext(): () => IntentContext {
  const store = useWorkoutStore();
  const modules = useModules();
  const overview = useOverview();
  const latest = useRef(overview);
  useEffect(() => {
    latest.current = overview;
  }, [overview]);
  return () => {
    const today = latest.current.today;
    return {
      isRunning: store.view() !== null,
      today: today
        ? { dayId: today.day.id, canStart: !today.isDone && today.day.exercises.length > 0 }
        : null,
      isVoiceOn: modules.isActive('voice'),
      isSupplementsOn: modules.isActive('supplements'),
    };
  };
}

/**
 * Shortcuts, Siri and the Action Button (R-202). Mounted once the app is in, so a shortcut that
 * opened a cold app waits in the queue of iOS until the plan and the workout are read.
 */
export function AppIntentsBridge() {
  const router = useRouter();
  const store = useWorkoutStore();
  const voice = useVoiceEntry();
  const contextNow = useIntentContext();

  const run = (action: IntentAction) => {
    switch (action.kind) {
      case 'start':
        // Starting twice is not possible: a second shortcut finds the workout running.
        if (store.start(action.dayId) === 'NothingToDo') return router.navigate('/');
        router.navigate('/workout/session');
        if (action.listen) void voice.open();
        return undefined;
      case 'session':
        router.navigate('/workout/session');
        if (action.listen) void voice.open();
        return undefined;
      case 'supplements':
        return router.navigate('/supplements');
      case 'home':
        return router.navigate('/');
      case 'unknown':
        return undefined;
    }
  };

  AppIntents.useAppIntents(async (pending) => {
    for (const invocation of pending) {
      // Opening a screen is safe to repeat, so a replay after a crash does no harm.
      run(intentAction(invocation.name, contextNow()));
      await AppIntents.removePendingInvocationAsync(invocation.id);
    }
  });
  return null;
}
