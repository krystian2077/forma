import { MARGIN, scrollInto } from './scrollInto';

const row = (top: number, offset = 0, height = 60) =>
  scrollInto({ top, height, offset, viewport: 300 });

describe('bringing a row into view', () => {
  it('leaves the list alone while the row is visible', () => {
    expect(row(0)).toBeNull();
    expect(row(300 - 60 - MARGIN)).toBeNull();
    expect(row(200, 100)).toBeNull();
  });

  it('scrolls just far enough for a row below', () => {
    expect(row(300 - 60 - MARGIN + 1)).toBe(1);
    expect(row(400)).toBe(400 + 60 + MARGIN - 300);
  });

  it('scrolls back to a row above, but never before the beginning', () => {
    expect(row(50, 100)).toBe(50 - MARGIN);
    expect(row(5, 100)).toBe(0);
  });

  it('shows the beginning of a row that does not fit', () => {
    expect(row(200, 0, 500)).toBe(200 - MARGIN);
  });
});
