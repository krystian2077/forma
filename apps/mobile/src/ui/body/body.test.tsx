import { render, screen } from '@testing-library/react-native';

import { bodyPaths, cropFor, isVisibleOn, mirror, sideFor } from './bodyGeometry';
import { BODY_HEIGHT, BODY_WIDTH, BACK, FRONT, HEAD, OUTLINE } from './bodyShapes';
import { BodyMap } from './BodyMap';
import { ExerciseThumb } from './ExerciseThumb';

const pointsOf = (path: string) =>
  [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)] as const);
const MUSCLES = [...new Set([...Object.keys(FRONT), ...Object.keys(BACK)])];
const shapes = [...Object.values(FRONT), ...Object.values(BACK)].flat();

describe('the drawing of the body', () => {
  it.each([...shapes, OUTLINE, HEAD])('%# stays in its box and is closed', (path) => {
    expect(path).toMatch(/^M [-\d. MLCZ]+Z$|^M[-\d. MLCZ]+Z$/);
    for (const [x, y] of pointsOf(path)) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(BODY_WIDTH);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(BODY_HEIGHT);
    }
  });

  it.each(shapes)('%# lies on the left half, so its mirror does not overlap it', (path) => {
    expect(Math.max(...pointsOf(path).map(([x]) => x))).toBeLessThan(BODY_WIDTH / 2);
  });

  it('mirrors x and keeps y', () => {
    expect(mirror('M10 20 C1.5 2 3 4 50 6 Z')).toBe('M90 20 C98.5 2 97 4 50 6 Z');
    expect(mirror(mirror(OUTLINE))).toBe(OUTLINE);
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
