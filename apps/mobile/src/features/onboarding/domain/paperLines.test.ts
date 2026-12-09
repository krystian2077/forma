import { paperText } from './paperLines';

const HEIGHT = 0.03;
const piece = (text: string, x: number, y: number) => ({ text, x, y, height: HEIGHT });

describe('the text of a photo of a plan', () => {
  it('puts the pieces of one row together, left to right, rows top to bottom', () => {
    expect(
      paperText([
        piece('3 × 8', 0.6, 0.205),
        piece('Przysiad', 0.1, 0.2),
        piece('Dzień A', 0.1, 0.1),
        piece('Wiosłowanie', 0.1, 0.3),
        piece('4 × 10', 0.62, 0.296),
      ]),
    ).toBe('Dzień A\nPrzysiad 3 × 8\nWiosłowanie 4 × 10');
  });

  it('keeps rows apart even when written close together', () => {
    expect(paperText([piece('Przysiad', 0.1, 0.2), piece('Martwy ciąg', 0.1, 0.225)])).toBe(
      'Przysiad\nMartwy ciąg',
    );
  });

  it('is empty for a photo without text, and leaves out empty pieces', () => {
    expect(paperText([])).toBe('');
    expect(paperText([piece('  ', 0.1, 0.1), piece(' Przysiad ', 0.1, 0.2)])).toBe('Przysiad');
  });
});
