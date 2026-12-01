import { BODY_HEIGHT, BODY_WIDTH, SHAPES, type Figure } from './bodyShapes';

export type BodySide = 'front' | 'back';

/** Structurally the list of docs/07: the design system does not know the domain. */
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

const POINT = /(-?[\d.]+) (-?[\d.]+)/g;

export const mirror = (path: string): string =>
  path.replace(POINT, (_, x: string, y: string) => `${+(BODY_WIDTH - Number(x)).toFixed(2)} ${y}`);

const WHOLE = new Map<string, string>();

/** Both halves. Mirroring a thousand points again for every row of a list would be felt. */
function whole(path: string): string {
  const known = WHOLE.get(path);
  if (known) return known;
  const both = `${path} ${mirror(path)}`;
  WHOLE.set(path, both);
  return both;
}

const shapesOf = (side: BodySide, figure: Figure = 'neutral') => SHAPES[figure][side];

const pathOf = (
  [side, figure]: readonly [BodySide, Figure],
  isWanted: (muscle: string) => boolean,
): string =>
  Object.entries(shapesOf(side, figure))
    .filter(([muscle]) => isWanted(muscle))
    .flatMap(([, shapes]) => shapes.map(whole))
    .join(' ');

/** One path per color: a list of thumbnails costs a few shapes, not a few hundred. */
export function bodyPaths(
  side: BodySide,
  { main, helping }: Highlights,
  figure: Figure = 'neutral',
): BodyPaths {
  const isMain = (muscle: string) => main.includes(muscle);
  const isHelping = (muscle: string) => !isMain(muscle) && helping.includes(muscle);
  const of = [side, figure] as const;
  return {
    outline: whole(SHAPES[figure].outline[side]),
    rest: pathOf(of, (muscle) => !isMain(muscle) && !isHelping(muscle)),
    helping: pathOf(of, isHelping),
    main: pathOf(of, isMain),
  };
}

export const isVisibleOn = (side: BodySide, muscle: string): boolean =>
  Object.hasOwn(shapesOf(side), muscle);

// Visible from both sides, but people look for them on one.
const FACING_BACK = new Set(['traps', 'shoulders_rear', 'calves']);

/** The side that shows the trained muscle best. */
export function sideFor(muscle: string | undefined): BodySide {
  if (!muscle) return 'front';
  return FACING_BACK.has(muscle) || !isVisibleOn('front', muscle) ? 'back' : 'front';
}

const SMALLEST_CROP = 74;
const AROUND = 8;
const BREAST = { x: 13, y: 34, size: SMALLEST_CROP };
const CROPS = new Map<string, string>();

function closeUp(muscle: string): string {
  const shapes = shapesOf(sideFor(muscle))[muscle] ?? [];
  const points = shapes.flatMap((path) =>
    [...path.matchAll(POINT)].map(([, x, y]) => [Number(x), Number(y)] as const),
  );
  if (points.length === 0) return `${BREAST.x} ${BREAST.y} ${BREAST.size} ${BREAST.size}`;
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  // Both halves are in the picture, so it is as wide as the muscle is far from the middle.
  const width = BODY_WIDTH - 2 * Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  const size = Math.max(SMALLEST_CROP, width + 2 * AROUND, height + 2 * AROUND);
  const top = (Math.max(...ys) + Math.min(...ys) - size) / 2;
  const y = Math.min(BODY_HEIGHT - size, Math.max(0, top));
  const round = (value: number) => Math.round(value * 10) / 10;
  return `${round((BODY_WIDTH - size) / 2)} ${round(y)} ${round(size)} ${round(size)}`;
}

/** A close-up for small thumbnails, as the value of `viewBox`. */
export function cropFor(muscle: string | undefined): string {
  const name = muscle ?? '';
  const known = CROPS.get(name) ?? closeUp(name);
  CROPS.set(name, known);
  return known;
}

export const WHOLE_BODY = `0 0 ${BODY_WIDTH} ${BODY_HEIGHT}`;
export const BODY_RATIO = BODY_HEIGHT / BODY_WIDTH;
