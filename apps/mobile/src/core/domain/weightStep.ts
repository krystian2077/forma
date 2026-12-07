/** The common plates: a pair of 1,25 kg, and what a machine or a cable stack moves by. */
const PLATES_G = 2_500;
const DUMBBELL_G = 2_000;
/** Light dumbbells come in whole kilograms. */
const LIGHT_DUMBBELL_G = 1_000;
const LIGHT_DUMBBELL_BELOW_G = 10_000;
const KETTLEBELL_G = 4_000;

/**
 * The smallest change of weight the equipment allows up from this weight (docs/09 §4). The
 * equipment is the code of the library (`dumbbell`, `kettlebell`…); anything else moves by plates.
 */
export function stepFor(equipment: string, grams: number): number {
  switch (equipment) {
    case 'dumbbell':
      return grams < LIGHT_DUMBBELL_BELOW_G ? LIGHT_DUMBBELL_G : DUMBBELL_G;
    case 'kettlebell':
      return KETTLEBELL_G;
    default:
      return PLATES_G;
  }
}

/** The step down to the next lighter weight: from 10 kg dumbbells to 9 kg, not to 8. */
export const stepDownFor = (equipment: string, grams: number): number =>
  stepFor(equipment, grams - 1);
