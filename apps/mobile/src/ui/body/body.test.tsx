import { render, screen } from '@testing-library/react-native';

import { bodyPaths, cropFor, isVisibleOn, mirror, sideFor } from './bodyGeometry';
import { BODY_HEIGHT, BODY_WIDTH, FIGURES, SHAPES } from './bodyShapes';
import { BodyMap } from './BodyMap';
import { ExerciseThumb } from './ExerciseThumb';

const pointsOf = (path: string) =>
  [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)] as const);
const { front: FRONT, back: BACK } = SHAPES.neutral;
const MUSCLES = [...new Set([...Object.keys(FRONT), ...Object.keys(BACK)])].filter(
  (muscle) => muscle !== 'other',
);
const ALL = FIGURES.map((figure) => [figure, SHAPES[figure]] as const);
const shapesOf = (figure: (typeof FIGURES)[number]) =>
  [SHAPES[figure].front, SHAPES[figure].back].flatMap((side) => Object.values(side).flat());

describe('the drawing of the body', () => {
  it.each(ALL)('%s stays in its box, closed, on its own half', (figure, { outline }) => {
    const shapes = shapesOf(figure);
    expect(shapes.length).toBeGreaterThan(40);
    for (const path of [...shapes, outline.front, outline.back]) {
      expect(path).toMatch(/^M[-\d. MLCZ]+Z$/);
      for (const [x, y] of pointsOf(path)) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(BODY_WIDTH / 2);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(BODY_HEIGHT);
      }
    }
  });

  it('all figures have the same muscles: only the proportions differ', () => {
    const told = FIGURES.map((figure) => [
      Object.keys(SHAPES[figure].front),
      Object.keys(SHAPES[figure].back),
    ]);
    expect(told[1]).toEqual(told[0]);
    expect(told[2]).toEqual(told[0]);
    expect(SHAPES.feminine.outline.front).not.toBe(SHAPES.masculine.outline.front);
  });

  it('mirrors x and keeps y', () => {
    expect(mirror('M10 20 C1.5 2 3 4 50 6 Z')).toBe('M90 20 C98.5 2 97 4 50 6 Z');
    const { front } = SHAPES.neutral.outline;
    expect(pointsOf(mirror(mirror(front)))).toEqual(pointsOf(front));
  });
});

describe('highlights', () => {
  const draw = (main: string[], helping: string[]) => bodyPaths('back', { main, helping });

  it('put every muscle into exactly one color', () => {
    const { rest, helping, main } = draw(['lats'], ['biceps', 'upper_back']);
    expect(main).toContain(BACK['lats']?.[0]);
    expect(helping).toContain(BACK['upper_back']?.[0]);
    expect(rest).not.toContain(BACK['lats']?.[0]);
    expect(rest).not.toContain(BACK['upper_back']?.[0]);
    expect(rest).toContain(BACK['glutes']?.[0]);
  });

  it('prefer the main color for a muscle given twice', () => {
    const { helping, main } = draw(['lats'], ['lats']);
    expect(main).not.toBe('');
    expect(helping).toBe('');
  });

  it('survive a muscle this version does not draw', () => {
    expect(draw(['wings'], []).main).toBe('');
  });
});

describe('a thumbnail', () => {
  it.each(MUSCLES)('of %s shows a side where the muscle is, inside the picture', (muscle) => {
    const side = sideFor(muscle);
    expect(isVisibleOn(side, muscle)).toBe(true);
    const [x = 0, y = 0, size = 0] = cropFor(muscle).split(' ').map(Number);
    const drawn = (side === 'front' ? FRONT : BACK)[muscle] ?? [];
    // Nearly all of the muscle has to be in the picture.
    const points = drawn.flatMap(pointsOf);
    const inside = points.filter(
      ([px, py]) => px >= x && px <= x + size && py >= y && py <= y + size,
    );
    expect(inside.length / points.length).toBeGreaterThan(0.9);
  });

  it('shows calves and traps from the back, where people look for them', () => {
    expect(['calves', 'traps', 'chest'].map(sideFor)).toEqual(['back', 'back', 'front']);
  });

  it('does not know what to show, so it shows the front', () => {
    expect(sideFor(undefined)).toBe('front');
  });

  it('is silent for VoiceOver, the labeled map is not', async () => {
    await render(<ExerciseThumb main={['lats']} helping={[]} />);
    expect(screen.queryByRole('image')).toBeNull();
    await render(<BodyMap width={70} main={['lats']} helping={[]} accessibilityLabel="Plecy" />);
    expect(screen.getByRole('image', { name: 'Plecy' })).toBeTruthy();
  });
});
