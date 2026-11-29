import { BACK, BODY_HEIGHT, BODY_WIDTH, FRONT, OUTLINE } from './bodyShapes';

export type BodySide = 'front' | 'back';
/** Structurally the list of docs/07: the design system does not know the domain. */
export type BodyMuscle = keyof typeof FRONT | keyof typeof BACK;

export interface Highlights {
  readonly main: readonly string[];
  readonly helping: readonly string[];
}

export interface BodyPaths {
  readonly outline: string;
  readonly rest: string;
  readonly helping: string;
  readonly main: string;
}

const SIDES = { front: FRONT, back: BACK };
const POINT = /(-?[\d.]+) (-?[\d.]+)/g;

export const mirror = (path: string): string =>
  path.replace(POINT, (_, x: string, y: string) => `${+(BODY_WIDTH - Number(x)).toFixed(2)} ${y}`);

const whole = (path: string): string => `${path} ${mirror(path)}`;

const pathOf = (side: BodySide, muscles: readonly string[]): string =>
  Object.entries(SIDES[side])
    .filter(([muscle]) => muscles.includes(muscle))
    .flatMap(([, shapes]) => shapes.map(whole))
    .join(' ');

const outline = whole(OUTLINE);

/** One path per color: a list of thumbnails costs a few shapes, not a few hundred. */
export function bodyPaths(side: BodySide, { main, helping }: Highlights): BodyPaths {
  const helpingOnly = helping.filter((muscle) => !main.includes(muscle));
  const rest = Object.keys(SIDES[side]).filter(
    (muscle) => !main.includes(muscle) && !helpingOnly.includes(muscle),
  );
  return {
    outline,
    rest: pathOf(side, rest),
    helping: pathOf(side, helpingOnly),
    main: pathOf(side, main),
  };
}

export const isVisibleOn = (side: BodySide, muscle: string): boolean =>
  Object.hasOwn(SIDES[side], muscle);

// Visible from both sides, but people look for them on one.
const FACING_BACK = new Set(['traps', 'shoulders_rear', 'calves']);

/** The side that shows the trained muscle best. */
export function sideFor(muscle: string | undefined): BodySide {
  if (!muscle) return 'front';
  return FACING_BACK.has(muscle) || !isVisibleOn('front', muscle) ? 'back' : 'front';
}

const LEGS = new Set(['quads', 'hamstrings', 'adductors', 'abductors', 'calves', 'glutes']);
const CROPS = {
  upper: { x: 5, y: 22, size: 90 },
  lower: { x: 1, y: 92, size: 98 },
  calves: { x: 5, y: 124, size: 90 },
};

/** A close-up for small thumbnails, as the value of `viewBox`. */
export function cropFor(muscle: string | undefined): string {
  const name = muscle === 'calves' ? 'calves' : LEGS.has(muscle ?? '') ? 'lower' : 'upper';
  const { x, y, size } = CROPS[name];
  return `${x} ${y} ${size} ${size}`;
}

export const WHOLE_BODY = `0 0 ${BODY_WIDTH} ${BODY_HEIGHT}`;
export const BODY_RATIO = BODY_HEIGHT / BODY_WIDTH;
