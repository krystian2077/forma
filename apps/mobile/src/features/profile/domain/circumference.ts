/** Where a tape goes, in the order one measures from the top (docs/22 §7). */
export const PARTS = ['chest', 'arm', 'waist', 'belly', 'hips', 'thigh', 'calf'] as const;
export type Part = (typeof PARTS)[number];

export const COLUMNS: Readonly<Record<Part, string>> = {
  chest: 'chest_mm',
  arm: 'arm_mm',
  waist: 'waist_mm',
  belly: 'belly_mm',
  hips: 'hips_mm',
  thigh: 'thigh_mm',
  calf: 'calf_mm',
};

export interface Circumference {
  readonly date: string;
  readonly part: Part;
  readonly mm: number;
}

/** Half a centimetre: what a tape can honestly tell. */
export const STEP_MM = 5;
const SHORTEST_MM = 150;
const LONGEST_MM = 2_000;

/** Where a part starts when it was never measured. */
const START_MM: Readonly<Record<Part, number>> = {
  chest: 950,
  arm: 320,
  waist: 800,
  belly: 850,
  hips: 980,
  thigh: 560,
  calf: 370,
};

export const changeCircumference = (mm: number, steps: number): number =>
  Math.min(LONGEST_MM, Math.max(SHORTEST_MM, mm + steps * STEP_MM));

/** The last measurement of a part, or somewhere usual. */
export const startingCircumference = (all: readonly Circumference[], part: Part): number =>
  all.filter((one) => one.part === part).at(-1)?.mm ?? START_MM[part];

/** The first and the last measurement of a part; null before two. */
export function changeOf(
  all: readonly Circumference[],
  part: Part,
): { first: number; last: number } | null {
  const own = all.filter((one) => one.part === part);
  const [first] = own;
  const last = own.at(-1);
  return first && last && own.length > 1 ? { first: first.mm, last: last.mm } : null;
}
