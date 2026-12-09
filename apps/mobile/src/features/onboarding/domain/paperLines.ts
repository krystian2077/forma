/** A piece of text found on a photo, measured from the top left in parts of the photo. */
export interface PaperPiece {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly height: number;
}

/** Two pieces share a row when their middles are closer than half a line. */
const SAME_ROW = 0.5;

const middle = ({ y, height }: PaperPiece) => y + height / 2;

/**
 * What Paste reads: a plan written as a table ("Przysiad   3 × 8") comes back from Vision as
 * separate pieces, and the parser of Wklej needs them on one line (docs/09 §7).
 */
export function paperText(pieces: readonly PaperPiece[]): string {
  const rows: PaperPiece[][] = [];
  const sorted = pieces.filter(({ text }) => text.trim() !== '').sort((a, b) => a.y - b.y);
  for (const piece of sorted) {
    const row = rows.at(-1);
    const first = row?.[0];
    const isSameRow =
      first !== undefined &&
      Math.abs(middle(piece) - middle(first)) < SAME_ROW * Math.max(piece.height, first.height);
    if (row && isSameRow) row.push(piece);
    else rows.push([piece]);
  }
  return rows
    .map((row) =>
      row
        .sort((a, b) => a.x - b.x)
        .map(({ text }) => text.trim())
        .join(' '),
    )
    .join('\n');
}
