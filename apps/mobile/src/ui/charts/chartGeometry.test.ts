import { barShares, linePoints, nearestIndex as nearest } from './chartGeometry';

const box = { width: 100, height: 50, padding: 10 };

describe('linePoints', () => {
  it('spreads values over the padded box, the highest on top', () => {
    expect(linePoints([40, 45, 50], box)).toEqual([
      { x: 10, y: 40 },
      { x: 50, y: 25 },
      { x: 90, y: 10 },
    ]);
  });

  it('draws a flat series through the middle instead of dividing by zero', () => {
    expect(linePoints([40, 40], box).map(({ y }) => y)).toEqual([25, 25]);
  });

  it('survives one value and none', () => {
    expect(linePoints([40], box)).toEqual([{ x: 10, y: 25 }]);
    expect(linePoints([], box)).toEqual([]);
  });
});

describe('barShares', () => {
  it('is relative to the tallest bar', () => {
    expect(barShares([5, 10, 0])).toEqual([0.5, 1, 0]);
  });

  it('survives empty and all-zero data', () => {
    expect(barShares([])).toEqual([]);
    expect(barShares([0, 0])).toEqual([0, 0]);
  });
});

describe('two lines drawn together', () => {
  const box = { width: 100, height: 50, padding: 0 };

  it('share one scale', () => {
    const [low] = linePoints([10, 20], box, [0, 10, 20]);
    expect(low?.y).toBe(25);
  });

  it('a finger finds the nearest point, never one outside', () => {
    expect(nearest(0, 5, box)).toBe(0);
    expect(nearest(60, 5, box)).toBe(2);
    expect(nearest(-30, 5, box)).toBe(0);
    expect(nearest(300, 5, box)).toBe(4);
    expect(nearest(40, 1, box)).toBe(0);
  });
});
