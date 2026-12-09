import {
  isHealthDataAvailable,
  queryQuantitySamples,
  requestAuthorization,
  saveWorkoutSample,
} from '@kingstinct/react-native-healthkit';
import { WorkoutActivityType } from '@kingstinct/react-native-healthkit/types';

/** Fits the AppleHealth port of health; the platform knows no features. */
interface Weighing {
  readonly at: Date;
  readonly kg: number;
}

const BODY_MASS = 'HKQuantityTypeIdentifierBodyMass';
const WORKOUT = 'HKWorkoutTypeIdentifier';

/**
 * Every type read later must be asked for here first: HealthKit ends the app on a query for a
 * type it was never asked about. Reading answers nothing, not an error, when the person said no.
 */
export const appleHealth = {
  isAvailable: (): boolean => isHealthDataAvailable(),
  allow: (): Promise<boolean> => requestAuthorization({ toRead: [BODY_MASS], toShare: [WORKOUT] }),
  async weightsSince(since: Date): Promise<readonly Weighing[]> {
    const samples = await queryQuantitySamples(BODY_MASS, {
      limit: 0,
      unit: 'kg',
      filter: { date: { startDate: since } },
    });
    return samples.map(({ startDate, quantity }) => ({ at: startDate, kg: quantity }));
  },
  async saveWorkout({ start, end }: { readonly start: Date; readonly end: Date }): Promise<void> {
    await saveWorkoutSample(WorkoutActivityType.traditionalStrengthTraining, [], start, end);
  },
};
