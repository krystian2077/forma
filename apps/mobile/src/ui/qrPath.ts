import { create } from 'qrcode';

export interface QrShape {
  /** Modules on a side. */
  readonly size: number;
  /** One SVG path of all dark modules, one unit each, joined along the rows. */
  readonly path: string;
}

/** Medium error correction: still readable from a scratched screen, and not too dense. */
export function qrShape(text: string): QrShape {
  const { modules } = create(text, { errorCorrectionLevel: 'M' });
  const { size } = modules;
  const parts: string[] = [];
  for (let row = 0; row < size; row += 1) {
    let start = -1;
    for (let column = 0; column <= size; column += 1) {
      const isDark = column < size && modules.get(row, column) === 1;
      if (isDark && start < 0) start = column;
      if (!isDark && start >= 0) {
        parts.push(`M${start} ${row}h${column - start}v1h${start - column}z`);
        start = -1;
      }
    }
  }
  return { size, path: parts.join('') };
}
