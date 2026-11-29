import { barShares, linePoints } from './chartGeometry';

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
