import { create } from 'qrcode';

import { qrShape } from './qrPath';

const URL = 'https://api.forma.example/p/abcdefghijklmnopqrstuv';

/** Paints the path back into modules, to compare with what the encoder made. */
function paint(path: string, size: number): boolean[][] {
  const grid = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  for (const [, x, y, width] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) {
    for (let column = Number(x); column < Number(x) + Number(width); column += 1) {
      const row = grid[Number(y)];
      if (row) row[column] = true;
    }
  }
  return grid;
}

describe('a QR code', () => {
  it('draws exactly the dark modules of the code', () => {
    const { modules } = create(URL, { errorCorrectionLevel: 'M' });
    const { size, path } = qrShape(URL);
    expect(size).toBe(modules.size);
    const expected = Array.from({ length: size }, (_, row) =>
      Array.from({ length: size }, (__, column) => modules.get(row, column) === 1),
    );
    expect(paint(path, size)).toEqual(expected);
  });

  it('joins neighbours into one stroke', () => {
    const { path } = qrShape(URL);
    // The top row starts with a finder pattern: seven dark modules in one piece.
    expect(path.startsWith('M0 0h7v1h-7z')).toBe(true);
  });
});
